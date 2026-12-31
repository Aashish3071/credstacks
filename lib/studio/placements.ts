import { artworkBounds, fitArtwork, heightOf, type Doc, type Size } from "./doc";
import { draw, paintMatte, type Assets } from "./draw";

export type Placement = { id:string; label:string; width:number; height:number; size?:Size };
export const placements:Placement[] = [
  {id:"feed",label:"Meta Feed",width:1080,height:1350,size:"4:5"},
  {id:"story",label:"Meta Stories / Reels · Snapchat",width:1080,height:1920,size:"9:16"},
  {id:"square",label:"Meta Square",width:1080,height:1080,size:"1:1"},
  {id:"landscape",label:"Google landscape",width:1200,height:628,size:"1.91:1"},
  {id:"google-square",label:"Google square",width:1200,height:1200,size:"1:1"},
  {id:"portrait",label:"Google portrait",width:960,height:1200,size:"4:5"},
];

export function renderPlacement(doc:Doc, assets:Assets, original:Size, target:Placement) {
  const {width,height,size}=target;
  if(![width,height].every(n=>Number.isInteger(n)&&n>=64&&n<=4096)||width*height>12000000)
    throw Error("Choose 64–4096 pixels per side and up to 12 megapixels.");
  if((doc.media&&!assets.media)||(doc.logo&&!assets.logo)) throw Error("Artwork or logo unavailable. Reopen the ad.");
  const canvas=document.createElement("canvas");
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext("2d");
  if(!ctx) throw Error("Canvas unavailable.");
  ctx.imageSmoothingQuality="high";
  const native=size??placements.find(p=>p.size&&width*p.height===height*p.width)?.size;
  if(native && (native!=="1.91:1" || original==="1.91:1")) {
    draw(ctx,width,doc,native,assets);
  } else {
    // Fit the original once, including any layers the advertiser added.
    let pic=assets.media;
    if(!pic || !fitArtwork(doc,original) || doc.logo || doc.texts.some(t=>t.text.trim())) {
      const source=document.createElement("canvas");
      source.width=Math.min(2048,Math.max(1080,width));
      source.height=Math.round(source.width*heightOf(original)/100);
      draw(source.getContext("2d")!,source.width,doc,original,assets);
      pic={source,w:source.width,h:source.height};
    }
    const {x,y,w,h}=artworkBounds(width,height,pic.w/pic.h);
    paintMatte(ctx,pic,width,height);
    ctx.drawImage(pic.source,x,y,w,h);
  }
  return canvas;
}

// Store the already compressed PNGs without a second compression pass.
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
  return n;
});
export async function placementZip(files:{name:string;blob:Blob}[]) {
  if(!files.length || files.length>16) throw Error("Select up to 16 sizes.");
  const parts:BlobPart[]=[], directory:BlobPart[]=[];
  let offset=0,length=0;
  for(const file of files) {
    const bytes=new Uint8Array(await file.blob.arrayBuffer());
    const name=new TextEncoder().encode(file.name);
    let crc=0xffffffff;
    for(const byte of bytes) crc=(crc>>>8)^table[(crc^byte)&255];
    const header=new Uint8Array(30);
    const v=new DataView(header.buffer);
    v.setUint32(0,0x04034b50,true);
    v.setUint16(4,20,true);
    v.setUint16(6,0x800,true);
    v.setUint16(12,33,true);
    v.setUint32(14,~crc,true);
    v.setUint32(18,bytes.length,true);
    v.setUint32(22,bytes.length,true);
    v.setUint16(26,name.length,true);
    const entry=new Uint8Array(46);
    const d=new DataView(entry.buffer);
    d.setUint32(0,0x02014b50,true);
    d.setUint16(4,20,true);
    entry.set(header.subarray(4),6);
    d.setUint32(42,offset,true);
    directory.push(entry,name);
    parts.push(header,name,file.blob);
    length+=46+name.length;
    offset+=30+name.length+bytes.length;
  }
  const end=new Uint8Array(22),v=new DataView(end.buffer);
  v.setUint32(0,0x06054b50,true);
  v.setUint16(8,files.length,true);
  v.setUint16(10,files.length,true);
  v.setUint32(12,length,true);
  v.setUint32(16,offset,true);
  return new Blob([...parts,...directory,end],{type:"application/zip"});
}
