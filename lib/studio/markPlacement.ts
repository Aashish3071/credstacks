import { artworkBounds,heightOf,plan,type Doc,type Size } from "./doc";
import { draw,type Picture } from "./draw";
import { findLogoSpace,type Area } from "./logo-space";

// Analyse the canvas that the editor/export will actually show. Only the
// initial offset is automatic; subsequent manual edits remain untouched.
export function positionMark(doc:Doc,size:Size,photo:Picture,logo:Picture,regions:Area[]|null=null):Doc {
  const canvas=document.createElement("canvas");
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx) return doc;
  const warn=(d:Doc,message:string)=>d.art?{...d,art:{...d.art,reviewWarning:message}}:d;
  const width=160,height=Math.round(heightOf(size)*width/100),unit=width/100;
  canvas.width=width;canvas.height=height;
  draw(ctx,width,doc,size,{media:photo,logo:null},{layer:"base"});
  const bg={w:width,h:height,data:ctx.getImageData(0,0,width,height).data};
  const frame=artworkBounds(width,height,photo.w/photo.h);
  const blocked=regions?.map(r=>({x:frame.x+r.x*frame.w/100,y:frame.y+r.y*frame.h/100,w:r.w*frame.w/100,h:r.h*frame.h/100}))??null;
  const story=size==="9:16";
  const safe={x:width*(story ? .08:.05),y:height*(story ? .14:.05),w:width*(story ? .84:.9),h:height*(story ? .66:.9)};
  let best:{doc:Doc;score:number;overlap:number;readable:number}|null=null;
  for(const scale of [1,.85,.7]){
    const start={...doc,nudge:{...doc.nudge,[size]:{...doc.nudge[size],logo:{dx:0,dy:0,scale}}}};
    const {logo:box}=plan(ctx,start,size,logo.w/logo.h,photo.w/photo.h);
    if(!box) continue;
    const w=Math.max(1,Math.round(box.w*unit)),h=Math.max(1,Math.round(box.h*unit));
    canvas.width=w;canvas.height=h;
    ctx.drawImage(logo.source,0,0,w,h);
    const pick=findLogoSpace(bg,{w,h,data:ctx.getImageData(0,0,w,h).data},blocked,safe);
    if(!pick) continue;
    const result={...start,nudge:{...start.nudge,[size]:{...start.nudge[size],logo:{dx:pick.x/unit-box.x,dy:pick.y/unit-box.y,scale}}}};
    const score=pick.score-(1-scale)*5;
    if(!best||score>best.score) best={doc:result,score,overlap:pick.overlap,readable:pick.readable};
    if(!pick.overlap&&pick.readable>=.95) break;
  }
  if(!best) return warn(doc,"No clear logo position found. Move the original mark before exporting.");
  if(best.overlap>0||best.readable<.85) return warn(best.doc,"Check logo position and contrast: no fully clear, readable placement was found.");
  if(regions===null) return warn(best.doc,"Logo placed using local contrast; subject and text clearance could not be verified.");
  return best.doc;
}
