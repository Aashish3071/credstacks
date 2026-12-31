import { mix, heightOf, lightness, type Doc, type Size, type Box } from "./doc";
import { draw, type Assets } from "./draw";
import { placements, place, preferences } from "./variation";

// Score the actual cropped pixels behind each measured line group. Use a small
// raster so this works on a phone without a second model call or large readbacks.
const linear = Array.from({length:256},(_,n)=>{
  const v=n/255;
  return v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
});
export function assess(data:Uint8ClampedArray, width:number, boxes:Box[], ink:string) {
  const lum = lightness(ink), unit = width/100;
  let worst = 0;
  const protect:string[] = [];
  for (const box of boxes) {
    if (box.pill) continue;
    const fg = box.color===ink ? lum : lightness(box.color);
    const threshold = box.px >= 6 ? 3 : 4.5;
    let count=0, faint=0, texture=0;
    for(let y=Math.max(0,Math.floor(box.y*unit)); y<Math.min(data.length/(4*width),(box.y+box.h)*unit); y++){
      let last:number|undefined;
      for(let x=Math.max(0,Math.floor(box.x*unit)); x<Math.min(width,(box.x+box.w)*unit); x++){
        const k=4*(width*y+x);
        const bg=.2126*linear[data[k]]+.7152*linear[data[k+1]]+.0722*linear[data[k+2]];
        const visible=bg+(fg-bg)*(box.alpha ?? 1);
        if ((Math.max(bg,visible)+.05)/(Math.min(bg,visible)+.05)<threshold) faint++;
        if(last!==undefined) texture+=Math.abs(bg-last);
        last=bg;
        count++;
      }
    }
    const fraction=count ? faint/count : 1;
    if(fraction>.08) protect.push(box.id);
    worst=Math.max(worst,100*fraction+80*texture/Math.max(1,count));
  }
  return {worst,protect};
}

// Measure the visible ink of transparent marks against its actual background.
// Keep the supplied artwork intact. Only use a backing when no clean site wins.
export function logoContrast(mark:Uint8ClampedArray, side:number, box:Box, bg:Uint8ClampedArray,width:number) {
  const lum=(data:Uint8ClampedArray,k:number)=>.2126*linear[data[k]]+.7152*linear[data[k+1]]+.0722*linear[data[k+2]];
  let total=0, faint=0, dark=0, light=0;
  for(let i=0;i<mark.length/4;i++){
    const a=mark[i*4+3]/255;
    if(a<.35) continue;
    const x=Math.floor((box.x+(i%side+.5)*box.w/side)*width/100);
    const y=Math.floor((box.y+(Math.floor(i/side)+.5)*box.h/side)*width/100);
    const base=lum(bg,4*(y*width+x)), ink=lum(mark,i*4);
    const weak=(v:number)=>{
      const seen=v+(ink-v)*a;
      return (Math.max(seen,v)+.05)/(Math.min(seen,v)+.05)<3;
    };
    total+=a;
    if(weak(base)) faint+=a;
    if(weak(.01)) dark+=a;
    if(weak(.95)) light+=a;
  }
  return {fraction:total ? faint/total : 1,backing:dark<light ? "#111111" : "#ffffff"};
}

function sampleMark(mark:Assets["logo"]) {
  if(!mark) return null;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=40;
  const ctx=canvas.getContext("2d");
  if(!ctx) return null;
  ctx.drawImage(mark.source,0,0,40,40);
  return ctx.getImageData(0,0,40,40).data;
}

export function reviewDesign(doc:Doc,size:Size,assets:Assets,style="",avoid:string[]=[]):Doc {
  if(!doc.art?.integrated || doc.layout!=="overlay" || !assets.media) return doc;
  const original=doc.art;
  const pref=preferences(style);
  const canvas=document.createElement("canvas");
  canvas.width=160;
  canvas.height=Math.ceil(heightOf(size)*1.6);
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) throw Error("Design review unavailable");
  const mark=sampleMark(assets.logo);
  const accent=doc.blendLogo && doc.logoColor || doc.main;
  const inks=pref.ink ? [pref.ink] : [...new Set([doc.on,mix("#101010",accent,.18),mix("#ffffff",accent,.08),"#000000","#ffffff"])];
  let best=Infinity, result=doc;
  const slots=pref.fixed ? [original] : placements;
  for(const {position,align} of slots) {
    const slot={position,align};
    const distance=Number(position!==original.position)*5+Number(align!==original.align)*2;
    const repeat=avoid.indexOf(place(slot));
    for(const scale of new Set([original.scale,Math.max(.65,original.scale*.82),Math.min(.65,original.scale)])) {
      for(const site of mark ? ["group","left","right"] : ["left"]) {
        const logoRight=site==="right", logoGrouped=site==="group";
        const art={...original,...slot,scale,logoRight,logoGrouped,protect:[] as string[],reviewWarning:undefined};
        const candidate={...doc,art};
        const p=draw(ctx,canvas.width,candidate,size,assets,{layer:"base"});
        const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const logo=mark && p.logo ? logoContrast(mark,40,p.logo,data,canvas.width) : null;
        const logoPlate=logo && logo.fraction>.12 ? mix(logo.backing,accent,.05) : undefined;
        const ragged=p.boxes.some(b=>b.lines.length>1 && b.lines.at(-1)!.length<.28*Math.max(...b.lines.map(l=>l.length)));
        for(const on of inks) {
          const boxes=p.boxes.map(b=>b.color===doc.on ? {...b,color:on} : b);
          const {worst,protect}=assess(data,canvas.width,boxes,on);
          const cost=(p.separatePhoto ? 400 : 0)+worst+distance+(repeat<0 ? 0 : 18/(1+repeat))+
            p.warnings.length*500+protect.length*24+(original.scale-scale)*16+
            (logo?.fraction??0)*22+(logoPlate?20:0)+(ragged?10:0)+
            (p.logo && !logoGrouped ? (p.logo.x>50)!==(align==="right")?4:2 : 0)+(doc.blendLogo && on===inks[0] && !pref.ink?1:0);
          if(cost<best) {
            best=cost;
            result={...candidate,on,art:{...art,protect,logoPlate}};
          }
        }
      }
    }
  }
  // Repaint all layers together. Per-box ink selection cannot see a missing
  // mark, truncated text or a collision introduced by the final composition.
  const final=draw(ctx,canvas.width,result,size,assets);
  const warning=doc.logo && !final.logo ? "Logo missing. Check your artwork before export." : undefined;
  return warning && result.art ? {...result,art:{...result.art,reviewWarning:warning}} : result;
}
