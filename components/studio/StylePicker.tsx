"use client";
import {useEffect,useRef,useState} from "react";
import type {Doc,Size} from "@/lib/studio/doc";
import {accentOf,editStyles,styleOf,type StyleId} from "@/lib/studio/edit-style";
import {loadFonts} from "@/lib/studio/draw";
import {sceneAssets} from "@/lib/studio/media";
import {styleStills} from "@/lib/studio/style-frames";
import styles from "./VideoTimeline.module.css";

const SAMPLE="Your words go here";
export function StylePicker({doc,size,scene,busy,listening,onPick}:{doc:Doc;size:Size;scene:number;busy:boolean;listening:boolean;onPick:(id:StyleId|null,accent?:string)=>void}){
  const [own,setOwn]=useState(false);
  const [stills,setStills]=useState<Partial<Record<StyleId,string>>>({});
  const [status,setStatus]=useState("");
  const color=useRef<HTMLInputElement>(null);
  const chosen=styleOf(doc);
  const shot=doc.shots?.[scene];
  const key=[shot?.blob,shot?.sourceStart??0,shot?.words,size].join("|");
  const latest=useRef(doc);latest.current=doc;
  // The person finder is a large download, so the tiles show a sample until someone asks for their own clip.
  useEffect(()=>{
    if(!own||!latest.current.shots?.[scene])return;
    let live=true;
    setStatus("Trying the styles on scene "+(scene+1)+"…");
    (async()=>{
      await loadFonts();
      const assets=await sceneAssets(latest.current,scene,Math.min(1,latest.current.shots![scene].seconds/2));
      if(!live)return;
      await styleStills(latest.current,size,scene,assets,editStyles.map(s=>s.id),SAMPLE,(id,url)=>{if(live)setStills(old=>({...old,[id]:url}));},()=>live);
      if(live)setStatus("");
    })().catch(()=>{if(live)setStatus("Couldn’t show your clip here. You can still choose a style.");});
    return()=>{live=false;};
  },[own,key,scene,size]);
  // The colour box reports every step while it is dragged. The video is rendered again only when it closes.
  useEffect(()=>{
    const box=color.current;
    if(!box||!chosen)return;
    const done=()=>onPick(chosen.id,box.value);
    box.addEventListener("change",done);
    return()=>box.removeEventListener("change",done);
  },[chosen,onPick]);
  return <section className={styles.styles} aria-label="Edit style">
    <div className={styles.toolbar}><h2>Edit style</h2><div className={styles.actions}>
      {chosen&&<label className={styles.accent}>Colour <input key={chosen.id+accentOf(doc)} ref={color} type="color" defaultValue={accentOf(doc)} disabled={busy}/></label>}
      {!own&&<button type="button" disabled={busy} onClick={()=>setOwn(true)}>Show on my clip</button>}
    </div></div>
    <div className={styles.styleRow}>
      <button type="button" className={styles.styleTile} aria-pressed={!chosen} disabled={busy} onClick={()=>onPick(null)}><span className={styles.plain} aria-hidden="true">Aa</span><strong>No style</strong><small>Your clip and plain captions</small></button>
      {editStyles.map(s=><button type="button" key={s.id} className={styles.styleTile} aria-pressed={chosen?.id===s.id} disabled={busy} onClick={()=>onPick(s.id)}>
        <img src={stills[s.id]??"/studio/styles/"+s.id+".jpg"} alt="" width={120} height={213}/><strong>{s.label}</strong><small>{s.use}</small></button>)}
    </div>
    <p role="status" className={styles.styleStatus}>{listening?"Listening to your clip to write the captions…":status||"Uses no credits. You can change or remove a style at any time."}</p>
  </section>;
}
