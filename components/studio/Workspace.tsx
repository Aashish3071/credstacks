"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/lib/studio/project";
import type { Item } from "@/lib/studio/store";
import { projects } from "./Conversation";
import { useStudio } from "./Studio";
import { BlobImg } from "./BrandPage";
import { Card } from "./Library";
import { Download } from "./Download";
import { Create, type Draft } from "./Create";
import { SymbolIcon } from "./Symbol";

const examples = [
  ["stride","Stride launch","image","Capture a running shoe mid-stride on a red track. Freeze the motion in hard afternoon light, with space above for a bold italic headline."],
  ["skin","Skin routine","ugc","Film a creator holding the cream beside her face in morning sunlight. Show her dispensing a little onto her hand, then gently applying it."],
  ["brew","Cold brew","image","Show a stream of cold brew pouring over clear ice. Use warm backlight, deep espresso shadows and an elegant serif headline."],
  ["drive","Coastal drive","video","Follow a yellow coupe around a coastal bend. Start close on the wheels and pull back to reveal the blue sea and cliffs."],
] as const;

export function Workspace({ account, route }: {account:boolean; route:string}) {
  const {items} = useStudio();
  const [plans, setPlans] = useState<Project[]>([]);
  const [saving, setSaving] = useState<Item|null>(null);
  const [error, setError] = useState(false);
  const [sample, setSample] = useState<Pick<Draft,"format"|"prompt">>();
  useEffect(() => {
    let active = true;
    if (account) projects().then(rows => { if (active) setPlans(rows); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [account]);
  const recent = [
    ...items.map(item => ({updated:item.updated, item})),
    ...plans.filter(p => !items.some(i => i.project===p.id || i.id===p.item)).map(plan => ({updated:plan.updated, plan}))
  ].sort((a,b)=>b.updated-a.updated).slice(0,4);
  return <div className="csHome">
    <Create route={route} sample={sample}/>
    <section className="studioRecent" aria-labelledby="csRecent">
      <div className="csRow"><h2 id="csRecent">{recent.length ? "Recent ads" : "Try an example"}</h2>
        <a href="#library">{recent.length ? "View all" : "My ads"} <SymbolIcon name="arrow"/></a>
      </div>
      {error && <p role="alert">Couldn’t load storyboards. <a href="#boards">Retry in projects</a></p>}
      <ul className="csTiles">{recent.length ? recent.map(r => "item" in r ?
        <Card key={r.item.id} item={r.item} onDownload={()=>setSaving(r.item)}/> :
        <li key={r.plan.id}><a className="csExample" href={"#board-"+r.plan.id}><BlobImg id={r.plan.pack.photo} alt=""/><b>{r.plan.pack.subject} · Storyboard</b></a></li>
      ) : examples.map(([image,title,format,prompt])=>
        <li key={image}><button className="csExample" aria-label={"Use example prompt for "+title} onClick={()=>setSample({format,prompt})}>
          <img src={"/studio/"+image+".webp"} alt=""/><b>{title}<SymbolIcon name="arrow"/></b>
        </button></li>)}</ul>
    </section>
    {saving && <Download item={saving} onClose={()=>setSaving(null)}/>}
  </div>;
}
