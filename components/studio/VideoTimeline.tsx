"use client";
import {useEffect,useRef,useState} from "react";
import {imageSizes,type Doc,type Size} from "@/lib/studio/doc";
import {moveShot,shotCaption,minShotSeconds,trimShot,timelineSeconds} from "@/lib/studio/video-edit";
import {exportVideo} from "@/lib/studio/media";
import {exportHyperframes} from "@/lib/studio/hyperframes-export";
import {type Item} from "@/lib/studio/store";
import {viewLabels} from "@/lib/studio/ugc";
import {go,useStudio} from "./Studio";
import styles from "./VideoTimeline.module.css";
import {HyperframesPreview} from "./HyperframesPreview";

type Edit={doc:Doc;size:Size};
const issue=(e:unknown)=>e instanceof Error?e.message:"Please try again.";
const seconds=(n:number)=>n.toFixed(1)+"s";
export function VideoTimeline({item}:{item:Item}){
  const {add}=useStudio();
  const [history,record]=useState<Edit[]>([{doc:item.doc,size:item.size}]);
  const [at,cursor]=useState(0);
  const [selected,select]=useState(0);
  const edit=history[at];
  const [preview,render]=useState<Edit>(edit);
  const [attempt,retry]=useState(0);
  const [live,setLive]=useState(!!item.doc.uploadedVideo);
  const [seekRequest,setSeekRequest]=useState<{time:number;nonce:number}|null>(null);
  const [url,setUrl]=useState("");
  const [ext,setExt]=useState("mp4");
  const [status,setStatus]=useState("Preparing preview…");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const player=useRef<HTMLVideoElement>(null);
  const lock=useRef(false);
  const shot=edit.doc.shots?.[selected];
  const isCurrent=preview===edit;
  function change(next:Edit){
    if(next.doc===edit.doc&&next.size===edit.size)return;
    record([...history.slice(0,at+1),next]);cursor(at+1);setNotice("");
  }
  function doc(next:Doc){change({...edit,doc:next});}
  function seek(i:number){
    select(i);
    const time=(edit.doc.shots??[]).slice(0,i).reduce((n,s)=>n+s.seconds,0);
    setSeekRequest(old=>({time,nonce:(old?.nonce??0)+1}));
    if(isCurrent&&player.current)player.current.currentTime=time;
  }
  function move(by:-1|1){
    const next=moveShot(edit.doc,selected,by);
    if(next!==edit.doc){doc(next);select(selected+by);}
  }
  useEffect(()=>{
    if(live){setUrl("");setError("");return;}
    let active=true,objectUrl="";
    setUrl("");setError("");setStatus("Preparing preview…");
    const timer=setTimeout(()=>{
      exportVideo(preview.doc,preview.size,n=>{if(!active)throw Error("Preview closed");setStatus("Preparing preview · "+Math.round(n*100)+"%");}).then(blob=>{
        if(!active)return;objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);setExt(blob.type.includes("webm")?"webm":"mp4");setStatus("Preview ready");
      }).catch(e=>{if(active)setError(issue(e));});
    },100);
    return()=>{active=false;clearTimeout(timer);if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[preview,attempt,live]);
  async function save(project:boolean){
    if(lock.current||(!item.doc.uploadedVideo&&(!isCurrent||!url||error)))return;
    lock.current=true;setBusy(true);setNotice("");
    try{
      if(project){
        const zip=await exportHyperframes(edit.doc,edit.size);
        const href=URL.createObjectURL(zip),a=document.createElement("a");
        a.href=href;a.download="credstacks-hyperframes.zip";a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
        setNotice("Project downloaded.");
      }else{
        const copy=await add({name:(item.name.slice(0,48)+" · Edited"),kind:"video",status:"ready",doc:edit.doc,size:edit.size,parentId:item.id,note:item.note,made:item.made});
        go("edit-"+copy.id);
      }
    }catch(e){setNotice(issue(e));}
    finally{lock.current=false;setBusy(false);}
  }
  const setText=(role:"headline"|"cta",value:string)=>{
    const old=edit.doc.texts.find(t=>t.role===role);
    if(old&&old.text!==value)doc({...edit.doc,texts:edit.doc.texts.map(t=>t===old?{...t,text:value.slice(0,100)}:t)});
  };
  return <div className={styles.page}>
    <header className={styles.header}><a href="#library" aria-label="Back to My ads">← My ads</a><h1>{item.name}</h1><div className={styles.actions}>
      <button type="button" disabled={at===0||busy} onClick={()=>cursor(at-1)}>Undo</button>
      <button type="button" disabled={at===history.length-1||busy} onClick={()=>cursor(at+1)}>Redo</button>
      <button type="button" disabled={busy||(!item.doc.uploadedVideo&&(!isCurrent||!url||!!error))} onClick={()=>save(false)}>Save copy</button>
    </div></header>
    <div className={styles.workspace}>
      <section className={styles.canvas} aria-label="Video preview">
        <div className={styles.toolbar}><label>Format <select value={edit.size} onChange={e=>change({...edit,size:e.target.value as Size})}>{imageSizes.map(s=><option key={s.id} value={s.id}>{s.label} · {s.id}</option>)}</select></label><span>{seconds(timelineSeconds(edit.doc))}</span></div>
        <div className={styles.actions}><button type="button" aria-pressed={!live} onClick={()=>{render(edit);setLive(false);}}>Render for export</button><button type="button" aria-pressed={live} onClick={()=>setLive(true)}>Live timeline</button></div>
        {live?<HyperframesPreview doc={edit.doc} size={edit.size} seek={seekRequest}/>:url?<video controls playsInline src={url} ref={player} onError={()=>setError("Video playback failed on this device.")}/>:<div className={styles.placeholder}><p role="status">{error?"Preview unavailable":status}</p></div>}
        {!live&&error&&<p role="alert">{error}</p>}
        {!live&&!isCurrent&&<p role="status">The timeline changed. Update the preview before exporting.</p>}
        {!live&&<div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={busy||(!error&&isCurrent)} onClick={()=>{if(isCurrent)retry(n=>n+1);else render(edit);}}>{isCurrent?"Retry preview":"Update preview"}</button>
          {url&&isCurrent&&!error&&<a className={styles.download} href={url} download={"credstacks-"+edit.size.replace(":","x")+"."+ext}>Download {ext.toUpperCase()}</a>}
        </div>}
      </section>
      <aside className={styles.inspector} aria-label="Edit selected scene">
        <h2>Scene {selected+1}</h2>
        {shot&&<>
          <p>{shot.view?viewLabels[shot.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"} · {seconds(shot.seconds)}</p>
          <div className={styles.actions}><button type="button" disabled={selected===0||busy} onClick={()=>move(-1)}>← Move earlier</button><button type="button" disabled={selected===(edit.doc.shots?.length??0)-1||busy} onClick={()=>move(1)}>Move later →</button></div>
          <label>Caption<textarea key={selected+":"+shot.words} defaultValue={shot.words} maxLength={200} onBlur={e=>{if(e.target.value!==shot.words)doc(shotCaption(edit.doc,selected,e.target.value));}}/></label>
          <small>{item.doc.uploadedVideo?"Captions do not change source audio.":"Changing captions does not change the recorded dialogue."}</small>
          <label>Trim end (seconds)<input key={selected+":"+shot.seconds} type="number" min={minShotSeconds(shot)} max={shot.seconds} step="any" defaultValue={shot.seconds} onBlur={e=>{
            if(e.target.value==="")return;
            const next=trimShot(edit.doc,selected,Number(e.target.value),shot.seconds);
            if(next===edit.doc&&Number(e.target.value)!==shot.seconds){setNotice("Keep the full spoken line. Trim between "+seconds(minShotSeconds(shot))+" and "+seconds(shot.seconds)+".");e.target.value=String(shot.seconds);}
            else if(Number(e.target.value)!==shot.seconds)doc(next);
          }}/></label>
          <small>{item.doc.uploadedVideo?"Trimming cuts picture and source audio together. Undo to restore.":"Trimming cannot cut off measured speech. Undo to restore the original length."}</small>
        </>}
        <h2>End card</h2>
        {item.doc.uploadedVideo&&<label className={styles.check}><input type="checkbox" checked={edit.doc.ending!==false} onChange={e=>doc({...edit.doc,ending:e.target.checked})}/> Add 3-second end card</label>}
        {edit.doc.ending!==false&&(["headline","cta"] as const).map(role=>{const text=edit.doc.texts.find(t=>t.role===role);return text?<label key={role}>{role==="cta"?"Call to action":"Headline"}<input key={role+":"+text.text} defaultValue={text.text} maxLength={100} onBlur={e=>setText(role,e.target.value)}/></label>:null;})}
        {item.doc.music&&<label className={styles.check}><input type="checkbox" checked={!!edit.doc.music} onChange={e=>doc({...edit.doc,editedTimeline:true,music:e.target.checked?item.doc.music:undefined})}/> Background music</label>}
        <button type="button" disabled={busy||(!item.doc.uploadedVideo&&(!isCurrent||!url||!!error))} onClick={()=>save(true)}>Export HyperFrames project</button>
      </aside>
    </div>
    <section className={styles.timeline} aria-label="Shot timeline"><div className={styles.toolbar}><h2>Timeline</h2><button type="button" disabled={busy||at===0} onClick={()=>{record([history[0]]);cursor(0);select(0);}}>Reset edits</button></div>
      <div className={styles.scenes}>{edit.doc.shots?.map((s,i)=><button type="button" key={i} aria-pressed={selected===i} className={styles.scene} onClick={()=>seek(i)}><strong>{i+1} · {s.view?viewLabels[s.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"}</strong><span>{seconds(s.seconds)}</span><span>{s.words||"No caption"}</span></button>)}{edit.doc.ending!==false&&<div className={styles.end}><b>End card</b><span>3s</span></div>}</div>
      <small>Edits use existing footage. No AI credits. The original ad is preserved when you save a copy.</small>
      {notice&&<p role="status">{notice}</p>}
    </section>
  </div>;
}
