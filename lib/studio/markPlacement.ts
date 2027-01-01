import { plan, type Doc, type Size } from "./doc";
import type { Picture } from "./draw";

// Score the actual artwork, without assigning a design family or a fixed logo slot.
// The editor stores only the initial offset. A manual move always wins.
export function positionMark(doc:Doc,size:Size,photo:Picture,logo:Picture):Doc {
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) return doc;
  const {logo:box,h}=plan(ctx,doc,size,logo.w/logo.h,photo.w/photo.h);
  if(!box) return doc;
  const sample=(image:Picture,w:number,height:number)=>{
    canvas.width=w;
    canvas.height=height;
    ctx.drawImage(image.source,0,0,w,height);
    return ctx.getImageData(0,0,w,height).data;
  };
  const luminance=(a:Uint8ClampedArray,i:number)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
  const mark=sample(logo,48,48);
  let weight=0,ink=0;
  for(let i=0;i<mark.length;i+=4){
    weight+=mark[i+3];
    ink+=mark[i+3]*luminance(mark,i);
  }
  if(!weight) return doc;
  ink/=weight;
  const bg=sample(photo,100,Math.ceil(h));
  const story=size==="9:16";
  const edge=story?8:5, top=story?h*.14:h*.05, bottom=h*(story ? .8 : .95);
  let best=-Infinity,dx=0,dy=0;
  for(let y=Math.ceil(top);y+box.h<=bottom;y+=2){
    for(let x=edge;x+box.w<=100-edge;x+=2){
      let sum=0,squares=0,n=0;
      for(let j=y-1;j<y+box.h+1;j++) for(let i=x-1;i<x+box.w+1;i++){
        const l=luminance(bg,4*(j*100+i));
        sum+=l;squares+=l*l;n++;
      }
      const mean=sum/n;
      const score=Math.abs(ink-mean)-3*Math.sqrt(Math.max(0,squares/n-mean*mean));
      if(score>best){best=score;dx=x-box.x;dy=y-box.y;}
    }
  }
  return {...doc,nudge:{...doc.nudge,[size]:{...doc.nudge[size],logo:{dx,dy,scale:1}}}};
}
