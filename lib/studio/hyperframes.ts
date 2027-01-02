// HyperFrames composition contract: https://hyperframes.heygen.com/concepts/compositions
// No installed renderer or network calls. All assets are local to the exported project.
export type Clip = {file:string; seconds:number; sourceStart?:number; crop?:{x:number;y:number}; still?:boolean; words?:string; heard?:number; cues?:{at:number;until?:number;text:string}[]};
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const num=(x:number)=>Math.round(x*1000)/1000;
const safeAsset=(s:string)=>{if(!/^assets\/[a-zA-Z0-9_.-]+$/.test(s))throw Error("Invalid project asset");return s;};
const timing=(start:number,duration:number,track:number)=>`data-start="${num(start)}" data-duration="${num(duration)}" data-track-index="${track}"`;
export function composition(clips:Clip[],width:number,height:number,audio?:string){
  if(!clips.length || !Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0)throw Error("Invalid timeline");
  let start=0; const parts:string[]=[];
  clips.forEach((clip,i)=>{
    if(!Number.isFinite(clip.seconds)||clip.seconds<=0)throw Error("Invalid shot duration");
    const attrs=`id="shot-${i}" class="clip visual" ${clip.crop?`style="object-position:${Math.max(0,Math.min(100,clip.crop.x))}% ${Math.max(0,Math.min(100,clip.crop.y))}%"`:""} src="${safeAsset(clip.file)}" ${timing(start,clip.seconds,0)}`;
    parts.push(clip.still?`<img ${attrs}>`:`<video ${attrs} playsinline ${clip.sourceStart?`data-media-start="${num(clip.sourceStart)}"`:""} ${audio?'muted data-volume="0"':'data-volume="1"'}></video>`);
    const capEnd=Math.min(clip.seconds,clip.heard!==undefined?clip.heard+.1:clip.seconds);
    const cues=clip.words ? (clip.cues?.length?clip.cues:[{at:0,text:clip.words,until:capEnd}]) : [];
    cues.forEach((c,j)=>{
      const at=Math.max(0,c.at),end=Math.min(capEnd,c.until??Infinity,cues[j+1]?.at??Infinity);
      if(Number.isFinite(at)&&end>at) parts.push(`<div id="caption-${i}-${j}" class="clip caption" ${timing(start+at,end-at,2)}>${esc(c.text)}</div>`);
    });
    start+=clip.seconds;
  });
  if(audio)parts.push(`<audio id="soundtrack" class="clip" src="${safeAsset(audio)}" ${timing(0,start,1)}></audio>`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Credstacks video</title><style>body{margin:0;background:#111}#root{position:relative;width:${width}px;height:${height}px;overflow:hidden;background:#111}.visual{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.caption{position:absolute;z-index:2;bottom:12%;left:7%;right:7%;text-align:center;font:700 ${Math.round(width*.044)}px/1.25 Arial,sans-serif;color:white;text-shadow:0 2px 6px #000;overflow-wrap:anywhere}</style></head><body><div id="root" data-composition-id="root" data-start="0" data-duration="${num(start)}" data-width="${width}" data-height="${height}" data-no-timeline>${parts.join("\n")}</div></body></html>`;
}
export function wav(sound:{length:number;sampleRate:number;numberOfChannels:number;getChannelData:(channel:number)=>Float32Array}):Blob{
  const channels=sound.numberOfChannels, length=sound.length;
  const buffer=new ArrayBuffer(44+length*channels*2),v=new DataView(buffer);
  const tag=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
  tag(0,"RIFF");v.setUint32(4,buffer.byteLength-8,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);
  v.setUint32(24,sound.sampleRate,true);v.setUint32(28,sound.sampleRate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,buffer.byteLength-44,true);
  const samples=Array.from({length:channels},(_,c)=>sound.getChannelData(c));
  for(let i=0;i<length;i++)for(let c=0;c<channels;c++){const x=Math.max(-1,Math.min(1,samples[c][i]||0));v.setInt16(44+(i*channels+c)*2,x<0?x*32768:x*32767,true);}
  return new Blob([buffer],{type:"audio/wav"});
}
// Standard uncompressed ZIP, with bounds checked before writing classic ZIP headers.
const crcTable=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0;});
export async function projectZip(files:{name:string;data:Blob}[]):Promise<Blob>{
  if(files.length>65535)throw Error("Project too large");
  const local:BlobPart[]=[],central:BlobPart[]=[];let offset=0,cdSize=0;const seen=new Set<string>();
  for(const {name,data} of files){
    if(!/^(index\.html|README\.txt|assets\/[A-Za-z0-9_.-]+)$/.test(name)||seen.has(name))throw Error("Invalid project filename");seen.add(name);
    const bytes=new TextEncoder().encode(name);let crc=0xffffffff;
    const reader=data.stream().getReader();for(;;){const {done,value}=await reader.read();if(done)break;for(const b of value)crc=(crc>>>8)^crcTable[(crc^b)&255];}crc=(crc^0xffffffff)>>>0;
    if(data.size>0xffffffff||offset+data.size+30+bytes.length>0xffffffff)throw Error("Project too large");
    const h=new ArrayBuffer(30),v=new DataView(h);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,data.size,true);v.setUint32(22,data.size,true);v.setUint16(26,bytes.length,true);
    const d=new ArrayBuffer(46),c=new DataView(d);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint32(16,crc,true);c.setUint32(20,data.size,true);c.setUint32(24,data.size,true);c.setUint16(28,bytes.length,true);c.setUint32(42,offset,true);
    local.push(h,bytes,data);central.push(d,bytes);offset+=30+bytes.length+data.size;cdSize+=46+bytes.length;
  }
  if(offset+cdSize+22>0xffffffff)throw Error("Project too large");
  const e=new ArrayBuffer(22),v=new DataView(e);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,cdSize,true);v.setUint32(16,offset,true);
  return new Blob([...local,...central,e],{type:"application/zip"});
}
