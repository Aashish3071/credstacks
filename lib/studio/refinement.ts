import { readDirection, type Direction } from "./direction";
import { readableOn, type Doc, type Focus } from "./doc";
import { readRegions } from "./protection";

export type Revision = { direction:Direction; regions:Focus[]; visual:boolean };

export function readRevision(raw:string):Revision|null {
  try {
    const value=JSON.parse(raw);
    const d=readDirection(value);
    if(!d?.title || typeof value.visual!=="boolean" ||
      ["headline","support","cta"].some(k=>typeof value[k]!=="string")) return null;
    return {direction:d,regions:readRegions(value.regions),visual:value.visual};
  } catch { return null; }
}

export function revisedDoc(doc:Doc,revision:Revision):Doc {
  const {direction:d,regions,visual}=revision;
  const copy:Record<string,string>={headline:d.headline,detail:d.support??"",cta:d.cta};
  return {...doc,layout:"overlay",font:d.font,main:d.color,on:readableOn(d.color),
    art:{integrated:true,autoReview:true,position:d.position,align:d.align,scale:d.scale,
      guard:true,regions:visual ? undefined : regions.length ? regions : doc.art?.regions ?? []},
    texts:doc.texts.map(t=>Object.hasOwn(copy,t.role) ?
      {...t,text:copy[t.role],font:undefined,color:undefined,align:undefined}:t),
    media:visual ? null : doc.media,focus:visual ? undefined : doc.focus,crop:{},nudge:{}};
}
