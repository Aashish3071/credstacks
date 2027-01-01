"use client";

import { useEffect, useRef, useState } from "react";
import { type Size, fitArtwork } from "@/lib/studio/doc";
import { loadFonts } from "@/lib/studio/draw";
import { stillAssets } from "@/lib/studio/media";
import { type Placement, placements, placementZip, renderPlacement } from "@/lib/studio/placements";
import { saveFile } from "@/lib/studio/save";
import { saveBlob, type Item } from "@/lib/studio/store";
import { exportImage, shrink } from "@/lib/studio/media";
import { adaptation, linkedSizes } from "@/lib/studio/adaptation";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import { go, useStudio } from "./Studio";
import styles from "./PlacementSheet.module.css";

type FilePreview={name:string;url:string;blob:Blob;small:boolean};

export function PlacementSheet({item,onClose}:{item:Item;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  const [custom,setCustom]=useState([1200,628]);
  const {add,items,left}=useStudio();
  const source=item.ask?.brief.complete?.size;
  const linked=linkedSizes(items,item);
  const lock=useRef(false);
  const [selected,setSelected]=useState<string[]>(()=>source
    ? placements.filter(p=>p.size===item.size).slice(0,1).map(p=>p.id)
    : ["feed","story","square"]);
  const [fit,setFit]=useState(false);
  const [files,setFiles]=useState<FilePreview[]>([]);
  const [zip,setZip]=useState<Blob>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [guides,setGuides]=useState(false);
  const [smallView,setSmallView]=useState(false);
  const urls=useRef<string[]>([]);
  const revision=useRef(0);
  const stem=item.name.replace(/[^\p{L}\p{N}]+/gu,"-").slice(0,70)||"ad";
  const choices:Placement[]=[...placements,{id:"custom",label:"Custom",width:custom[0],height:custom[1]}];
  const targets=choices.filter(p=>selected.includes(p.id));
  const other=source ? [...new Set(targets.map(p=>p.size).filter((s):s is Size=>!!s&&s!==source))] : [];
  const needed=other.filter(s=>!linked.has(s));
  const waiting=other.some(s=>linked.get(s)?.status==="working");
  const cost=needed.length*IMAGE_CREDITS;
  async function generate(){
    if(lock.current || !source || !needed.length) return;
    if(!left?.on || left.confirm || left.credit<cost) return setError("Check your account and available image credits.");
    lock.current=true;
    setBusy(true);
    setError("");
    let submitted=0;
    try {
      // Render once at the original ratio. Never feed a padded preview back to the model.
      const assets=await stillAssets(item.doc);
      if(!assets.media || (item.doc.logo&&!assets.logo)) throw Error("Reopen the ad to load its artwork.");
      const original=await exportImage(item.ask?.brief.complete?.exactLogo ? {...item.doc,logo:null} : item.doc,source);
      const from=await saveBlob(await shrink(original,1600));
      for(const size of needed){
        await add(adaptation(item,size,from));
        submitted++;
      }
      ref.current?.close();
      go("library");
    } catch(e) {
      setError((submitted?submitted+" submitted. Check My ads. ":"")+(e instanceof Error?e.message:"Could not start the resize."));
    } finally {lock.current=false;setBusy(false);}
  }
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
        const version=!fit && target.size ? linked.get(target.size) : undefined;
        if(!fit && source && target.size && target.size!==source && version?.status!=="ready")
          throw Error("Wait for AI resize to finish in My ads.");
        const canvas=version ? renderPlacement(version.doc,await stillAssets(version.doc),target.size!,target)
          : renderPlacement(item.doc,assets,source??item.size,target);
        const blob=await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(Error("PNG export failed.")),"image/png"));
        canvas.width=canvas.height=1;
        if(token!==revision.current) return;
        const url=URL.createObjectURL(blob);
        urls.current.push(url);
        const ratio=assets.media ? assets.media.w/assets.media.h : 1;
        const fraction=ratio*target.height/target.width;
        const small=!version && !!fitArtwork(item.doc,target.size??item.size) && Math.min(fraction,1/fraction)<0.6;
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
  return <dialog className={styles.sheet} ref={ref} onCancel={e=>{if(busy)e.preventDefault();}} onClose={onClose} aria-labelledby="sizes-title">
    <header><h2 id="sizes-title">Resize &amp; download</h2><button className="btn" type="button" disabled={busy} onClick={()=>ref.current?.close()}>Close</button></header>
    <p>{source?"Original PNGs are free. AI resize creates a separate edge-to-edge ad for each new shape in My ads.":"Free PNG exports. Check any manual crops before saving."}</p>
    <fieldset disabled={busy}>
      <legend>Placements</legend>
      <div className={styles.grid}>{choices.map(p=>
        <label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>{
          reset();setSelected(e.target.checked?[...selected,p.id]:selected.filter(id=>id!==p.id));
        }}/><span>{p.label}<small>{p.width} × {p.height}</small></span></label>)}</div>
      {selected.includes("custom")&&<div className={styles.grid}>{["Width","Height"].map((s,i)=>
        <label key={s}>{s}<input type="number" inputMode="numeric" min="64" max="4096" value={custom[i]||""}
          onChange={e=>{reset();setCustom(custom.map((n,k)=>k===i?Number(e.target.value):n));}}/></label>)}</div>}
      {other.length>0&&<label><input type="checkbox" checked={fit} onChange={e=>{reset();setFit(e.target.checked);}}/>Free fit instead · adds margins</label>}
    </fieldset>
    {selected.includes("custom")&&<p>Custom dimensions use free fit and may include margins.</p>}
    {!fit && other.some(s=>linked.has(s))&&<p>Using saved AI sizes where available. Review the copy and logo before publishing.</p>}
    {error&&<p role="alert">{error}</p>}
    {!fit && waiting ? <p role="status">Creating your sizes. Check My ads for progress.</p> :
    !fit && cost>0 ? <button type="button" className="btn main" disabled={busy} onClick={generate}>{busy?"Preparing…":"AI resize · "+cost+" credit"+(cost===1?"":"s")}</button> :
    !files.length?<button className="btn main" type="button" disabled={!targets.length||busy} onClick={prepare}>{busy?"Preparing…":"Preview selected sizes"}</button>:
    <>
      <label><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Show approximate placement margins</label>
      <label><input type="checkbox" checked={smallView} onChange={e=>setSmallView(e.target.checked)}/> Check readability at 180px</label>
      {guides&&<small>Dashed lines approximate placement controls. They are excluded from the PNG.</small>}
      <div className={styles.grid}>{files.map((f,i)=><figure key={f.url}>
        <div style={smallView?{maxWidth:180,marginInline:"auto"}:undefined} className={guides?styles.guide:undefined} data-story={targets[i].height/targets[i].width>1.6}>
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
