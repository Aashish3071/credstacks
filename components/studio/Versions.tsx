"use client";

import { useEffect, useRef, useState } from "react";
import { AdCanvas } from "./AdCanvas";
import { BlobImg } from "./BrandPage";
import type { Item } from "@/lib/studio/store";

export function Versions({item,items,close}:{item:Item;items:Item[];close:()=>void}) {
  const modal=useRef<HTMLDialogElement>(null);
  const [choice,setChoice]=useState(item.from ? "" : item.parentId ?? "");
  useEffect(()=>{
    const dialog=modal.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const family=item.series ?? item.id;
  const others=items.filter(i=>i.status==="ready" && i.id!==item.id &&
    ((i.series??i.id)===family || i.id===item.parentId)).sort((a,b)=>a.created-b.created);
  const comparison=others.find(i=>i.id===choice) ?? (!item.from ? others[0] : undefined);
  const preview=(ad:Item)=><div style={{minWidth:0}}>
    <a href={"#edit-"+ad.id} onClick={close}>{ad.name}</a>
    <AdCanvas doc={ad.doc} size={ad.size} label={ad.name}/>
    <small>{ad.ask?.brief.complete?.edit || ad.ask?.brief.complete?.intent.style}</small>
  </div>;
  return <dialog ref={modal} aria-label="Compare versions" onCancel={close} style={{width:"min(940px,96vw)",margin:"auto",border:0,borderRadius:16,padding:16}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
      <strong>Compare versions</strong><button type="button" className="btn" onClick={close}>Close</button>
    </div>
    <label className="field">Compare with
      <select value={comparison?.id??""} onChange={e=>setChoice(e.target.value)} style={{maxWidth:"100%"}}>
        {item.from && <option value="">Snapshot before this edit</option>}
        {others.map((i,n)=><option value={i.id} key={i.id}>{n+1}. {i.name} · {new Date(i.created).toLocaleString()}</option>)}
      </select>
    </label>
    <div className="csComparison">
      {comparison ? preview(comparison) : item.from ? <div>Before this edit<BlobImg id={item.from} alt="Artwork before revision"/></div> : <p>No other saved versions.</p>}
      {preview(item)}
    </div>
  </dialog>;
}
