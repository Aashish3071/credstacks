import { heightOf, lightness, type Doc, type Size, type Box } from "./doc";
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

export function reviewDesign(doc:Doc,size:Size,assets:Assets,style="",avoid:string[]=[]):Doc {
  if(!doc.art?.integrated || doc.layout!=="overlay" || !assets.media) return doc;
  const original=doc.art;
  const pref=preferences(style);
  const canvas=document.createElement("canvas");
  canvas.width=160;
  canvas.height=Math.ceil(heightOf(size)*1.6);
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) return doc;
  let best=Infinity, result=doc;
  const slots=pref.fixed ? [original] : placements;
  for(const {position,align} of slots) {
    const slot={position,align};
    const distance=Number(position!==original.position)*5+Number(align!==original.align)*2;
    const repeat=avoid.indexOf(place(slot));
    for(const scale of new Set([original.scale,Math.max(.65,original.scale*.82),Math.min(.65,original.scale)])) {
      const art={...original,...slot,scale,protect:[] as string[]};
      const candidate={...doc,art};
      const p=draw(ctx,canvas.width,candidate,size,assets,{layer:"base"});
      const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      for(const on of pref.ink ? [pref.ink] : [doc.on,"#161616","#000000","#ffffff"]) {
        const boxes=p.boxes.map(b=>b.color===doc.on ? {...b,color:on} : b);
        const {worst,protect}=assess(data,canvas.width,boxes,on);
        const cost=(p.separatePhoto ? 400 : 0)+worst+distance+(repeat<0 ? 0 : 18/(1+repeat))+
          p.warnings.length*60+protect.length*15+(original.scale-scale)*12;
        if(cost<best) {
          best=cost;
          result={...candidate,on,art:{...art,protect}};
        }
      }
    }
  }
  return result;
}
