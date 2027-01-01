import { newDoc, type Size } from "./doc";
import type { Item } from "./store";

export function placementDirection(size:Size) {
  const brief={
    "9:16":"Create a vertical 9:16 phone ad for Instagram Stories, Reels and Snapchat. Use the full height. Keep the identity, copy and CTA clear of the top and bottom app controls while continuing the scene behind those controls.",
    "1.91:1":"Design a wide horizontal 1200 × 628 Google ad. Re-stage the scene across the full width and reflow the copy for a short, wide canvas. Use readable type.",
    "4:5":"Design a portrait 4:5 Instagram and Facebook feed ad. Balance the product and message across the whole portrait frame.",
    "1:1":"Design a square social and Google ad. Rebalance focal point and copy across the entire square."
  }[size];
  return brief+" Rebuild the composition for this shape from the original elements. Let the scene run naturally through all four edges. No embedded poster, letterboxing, empty filler bands, stretched edges or blurred copies. Preserve the campaign’s exact words, logo, product proportions, label, colours and typography. Keep every word and the product in frame.";
}

export function adaptation(parent:Item, size:Size, from:string):Omit<Item,"id"|"created"|"updated"> {
  const ask=parent.ask, source=ask?.brief.complete;
  if(!ask || !source || parent.kind!=="image" || !from || size===source.size) throw Error("Choose a different size for an existing AI ad.");
  const doc=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",
    logo:null,media:null,name:"",headline:"",detail:"",cta:""});
  doc.fullArtwork=true;
  doc.art={integrated:true,position:"bottom",align:"left",scale:1};
  const exactLogo=!!source.exactLogo && !!parent.doc.logo;
  if(exactLogo) doc.logo=parent.doc.logo;
  const logo=exactLogo ? undefined : parent.doc.logo||ask.logo;
  return {kind:"image",size,status:"working",from,doc,parentId:parent.id,series:parent.series??parent.id,
    name:ask.brief.subject+" · "+(size==="1.91:1"?"Google landscape":size==="9:16"?"Story & Snap":size),
    ask:{...ask,logo,brief:{...ask.brief,complete:{size,intent:source.intent,exactLogo,logo:!!logo,adaptation:true,edit:placementDirection(size)}}}};
}

export function linkedSizes(items:Item[],parent:Item) {
  const result=new Map<Size,Item>();
  for(const item of items) {
    const complete=item.ask?.brief.complete;
    if(item.parentId!==parent.id || !complete?.adaptation || item.status==="failed") continue;
    const prior=result.get(complete.size);
    if(!prior || prior.created<item.created) result.set(complete.size,item);
  }
  return result;
}
