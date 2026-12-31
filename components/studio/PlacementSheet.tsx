"use client";

import { useEffect, useRef, useState } from "react";
import { fitArtwork } from "@/lib/studio/doc";
import { loadFonts } from "@/lib/studio/draw";
import { stillAssets } from "@/lib/studio/media";
import { type Placement, placements, placementZip, renderPlacement } from "@/lib/studio/placements";
import { saveFile } from "@/lib/studio/save";
import type { Item } from "@/lib/studio/store";
import styles from "./PlacementSheet.module.css";

type FilePreview={name:string;url:string;blob:Blob;small:boolean};

export function PlacementSheet({item,onClose}:{item:Item;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [custom,setCustom]=useState([1200,628]);
  const [selected,setSelected]=useState<string[]>(["feed","story","square"]);
  const [files,setFiles]=useState<FilePreview[]>([]);
  const [zip,setZip]=useState<Blob>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [guides,setGuides]=useState(false);
  const urls=useRef<string[]>([]);
  const revision=useRef(0);
  const stem=item.name.replace(/[^\p{L}\p{N}]+/gu,"-").slice(0,70)||"ad";
  const choices:Placement[]=[...placements,{id:"custom",label:"Custom",width:custom[0],height:custom[1]}];
  const targets=choices.filter(p=>selected.includes(p.id));
  function reset() {
    revision.current++;
    urls.current.forEach(url=>URL.revokeObjectURL(url));
    urls.current=[];
    setFiles([]);setZip(undefined);setError("");
  }
  useEffect(()=>{
    ref.current?.showModal();
    return ()=>{revision.current++;urls.current.forEach(url=>URL.revokeObjectURL(url));};
  },[]);
  async function prepare() {
    reset();
    const token=revision.current;
    setBusy(true);
    try {
      await loadFonts();
      const assets=await stillAssets(item.doc);
      const result:FilePreview[]=[];
      for(const target of targets) {
        if(token!==revision.current) return;
        const canvas=renderPlacement(item.doc,assets,item.ask?.brief.complete?.size??item.size,target);
        const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error("PNG export failed.")),"image/png"));
        canvas.width=canvas.height=1;
        if(token!==revision.current) return;
        const url=URL.createObjectURL(blob);
        urls.current.push(url);
        const ratio=assets.media ? assets.media.w/assets.media.h : 1;
        const fraction=ratio*target.height/target.width;
        const small=!!fitArtwork(item.doc,target.size??item.size) && Math.min(fraction,1/fraction)<0.6;
        result.push({small,name:stem+"-"+target.id+"-"+target.width+"x"+target.height+".png",blob,url});
      }
      if(result.length>1) {
        const archive=await placementZip(result);
        if(token!==revision.current) return;
        setZip(archive);
      }
      setFiles(result);
    } catch(e) {setError(e instanceof Error?e.message:"Could not export these sizes.");}
    finally {setBusy(false);}
  }
  return <dialog className={styles.sheet} ref={ref} onClose={onClose} aria-labelledby="sizes-title">
    <header><h2 id="sizes-title">Resize &amp; download</h2><button className="btn" type="button" onClick={()=>ref.current?.close()}>Close</button></header>
    <p>Free PNG exports. Extra space uses colours from your artwork. Check any manual crops before saving.</p>
    <fieldset disabled={busy}>
      <legend>Placements</legend>
      <div className={styles.grid}>{choices.map(p=>
        <label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>{
          reset();setSelected(e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id));
        }}/><span>{p.label}<small>{p.width} × {p.height}</small></span></label>)}</div>
      {selected.includes("custom")&&<div className={styles.grid}>{["Width","Height"].map((s,i)=>
        <label key={s}>{s}<input type="number" inputMode="numeric" min="64" max="4096" value={custom[i]||""}
          onChange={e=>{reset();setCustom(custom.map((n,k)=>k===i?Number(e.target.value):n));}}/></label>)}</div>}
    </fieldset>
    {error&&<p role="alert">{error}</p>}
    {!files.length?<button className="btn main" type="button" disabled={!targets.length||busy} onClick={prepare}>{busy?"Preparing…":"Preview selected sizes"}</button>:
    <>
      <label><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Show approximate placement margins</label>
      <div className={styles.grid}>{files.map((f,i)=><figure key={f.url}>
        <div className={guides?styles.guide:undefined} data-story={targets[i].height/targets[i].width>1.6}>
          <img src={f.url} alt={targets[i].label+" preview"}/>
        </div>
        <figcaption>{targets[i].label}</figcaption>
        {f.small&&<p>Large margins. Check the text at placement size before publishing.</p>}
        {f.blob.size>5120*1024&&targets[i].label.startsWith("Google")&&<p>Over 5 MB. Compress this PNG before uploading.</p>}
        <button type="button" className="btn" onClick={()=>saveFile(f.blob,f.name)}>Save {targets[i].width} × {targets[i].height}</button>
      </figure>)}</div>
      {zip&&<button type="button" className="btn main" onClick={()=>saveFile(zip,stem+"-placements.zip")}>Save all {files.length} as ZIP</button>}
    </>}
  </dialog>;
}
