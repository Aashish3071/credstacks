"use client";
import {useEffect,useRef,useState} from "react";
import {imageSizes,type Doc,type Size,type Crop} from "@/lib/studio/doc";
import {moveShot,shotCaption,minShotSeconds,trimShot,timelineSeconds,splitShot,audioLevel,clipLevel,editCommand,volumeOf,applyCues,wordCues,type CaptionCue} from "@/lib/studio/video-edit";
import {exportVideo,videoThumbnail,uploadedSound,mixSound,audioPeaks} from "@/lib/studio/media";
import {getBlob,saveBlob} from "@/lib/studio/store";
import {serverVideo} from "@/lib/studio/export-client";
import type {NativeReport} from "@/lib/studio/native-video.mjs";
import {exportHyperframes} from "@/lib/studio/hyperframes-export";
import {type Item} from "@/lib/studio/store";
import {viewLabels} from "@/lib/studio/ugc";
import {go,useStudio} from "./Studio";
import styles from "./VideoTimeline.module.css";
import {HyperframesPreview} from "./HyperframesPreview";

function TimelineThumb({blob,start=0}:{blob?:string;start?:number}){
  const [url,setUrl]=useState("");
  useEffect(()=>{let active=true,source="";setUrl("");if(blob)getBlob(blob).then(b=>b?videoThumbnail(b,start):null).then(b=>{if(active&&b){source=URL.createObjectURL(b);setUrl(source);}}).catch(()=>{});return()=>{active=false;if(source)URL.revokeObjectURL(source);};},[blob,start]);
  return url?<img className={styles.thumb} src={url} alt=""/>:<span className={styles.clipBar} aria-hidden="true"/>;
}
type Edit={doc:Doc;size:Size};
const issue=(e:unknown)=>e instanceof Error?e.message:"Please try again.";
const seconds=(n:number)=>n.toFixed(1)+"s";
export function VideoTimeline({item}:{item:Item}){
  const {add,left}=useStudio();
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
  const [report,setReport]=useState<NativeReport|null>(null);
  const [wave,setWave]=useState<number[]>([]);
  const [tab,setTab]=useState<"scene"|"audio"|"finish">("scene");
  const rendered=useRef<Blob|null>(null);
  const retryMp4=useRef<Blob|null>(null);
  const [status,setStatus]=useState("Preparing preview…");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [command,setCommand]=useState("");
  const [suggestion,setSuggestion]=useState("");
  const [frameSuggestion,setFrameSuggestion]=useState<Crop|null>(null);
  const [cueDraft,setCueDraft]=useState<CaptionCue[]|null>(null);
  const [splitAt,setSplitAt]=useState("");
  const player=useRef<HTMLVideoElement>(null);
  const lock=useRef(false);
  const shot=edit.doc.shots?.[selected];
  const isCurrent=preview===edit;
  function change(next:Edit){
    if(next.doc===edit.doc&&next.size===edit.size)return;
    setSuggestion("");setFrameSuggestion(null);
    record([...history.slice(0,at+1),next]);cursor(at+1);setNotice("");
  }
  function doc(next:Doc){change({...edit,doc:next});}
  function seek(i:number){
    if(busy)return;
    select(i);setTab("scene");setSplitAt("");setCueDraft(null);setSuggestion("");
    const time=(edit.doc.shots??[]).slice(0,i).reduce((n,s)=>n+s.seconds,0);
    setSeekRequest(old=>({time,nonce:(old?.nonce??0)+1}));
    if(isCurrent&&player.current)player.current.currentTime=time;
  }
  async function assist(action:"captions"|"command"|"reframe"){
    if(busy||!left)return;
    setBusy(true);setNotice("");setSuggestion("");setCueDraft(null);setFrameSuggestion(null);
    try{
      let frameId:string|undefined;
      if(action==="reframe"){const source=shot?.blob?await getBlob(shot.blob):null;if(!source)throw Error("No source frame.");frameId=await saveBlob(await videoThumbnail(source,shot?.sourceStart??0));}
      const res=await fetch("/api/studio/video-assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(action==="captions"?{action,id:shot?.blob,start:shot?.sourceStart??0,seconds:shot?.seconds}:action==="reframe"?{action,id:frameId,size:edit.size}:{action,prompt:command,seconds:shot?.seconds})});
      const data=await res.json();if(!res.ok)throw Error(data.error||"Assist unavailable.");
      if(action==="captions"){const cues=wordCues(data.words,shot!.seconds);if(!cues.length)throw Error("No timed speech found.");setCueDraft(cues);}
      else if(action==="reframe"){setFrameSuggestion(data.crop);}
      else if(typeof data.command==="string"&&data.command!=="UNSUPPORTED"&&editCommand(edit.doc,selected,data.command).doc!==edit.doc)setSuggestion(data.command);
      else setNotice("This request cannot be applied to the selected scene. Try a specific trim, caption or audio change.");
    }catch(e){setNotice(issue(e));}finally{setBusy(false);}
  }
  function move(by:-1|1){
    const next=moveShot(edit.doc,selected,by);
    if(next!==edit.doc){doc(next);select(selected+by);}
  }
  useEffect(()=>{
    if(live){setUrl("");setError("");return;}
    setReport(null);rendered.current=null;retryMp4.current=null;
    let active=true,objectUrl="";
    setUrl("");setError("");setStatus("Preparing preview…");
    const timer=setTimeout(()=>{
      exportVideo(preview.doc,preview.size,n=>{if(!active)throw Error("Preview closed");setStatus("Preparing preview · "+Math.round(n*100)+"%");}).then(async blob=>{
        if(!active)return;
        if(blob.type.includes("webm"))retryMp4.current=blob;
        if(blob.type.includes("webm")&&left){
          setStatus("Converting to advertising-compatible MP4…");
          retryMp4.current=blob;
          try{const result=await serverVideo(blob);if(!active)return;blob=result.file;setReport(result.report);retryMp4.current=null;}
          catch(e){if(!active)return;setNotice(issue(e)+" WebM preview is available; retry MP4 below.");}
        }
        if(!active)return;rendered.current=blob;objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);setExt(blob.type.includes("webm")?"webm":"mp4");setStatus("Preview ready");
      }).catch(e=>{if(active)setError(issue(e));});
    },100);
    return()=>{active=false;clearTimeout(timer);if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[preview,attempt,live]);
  useEffect(()=>{let active=true;setWave([]);const timer=setTimeout(()=>{const job=edit.doc.uploadedVideo?uploadedSound(edit.doc):edit.doc.shots?.some(s=>s.voice)||edit.doc.music?mixSound(edit.doc):Promise.resolve(null);job.then(b=>{if(active&&b)setWave(audioPeaks(b,120));}).catch(()=>{});},250);return()=>{active=false;clearTimeout(timer);};},[edit.doc]);
  async function review(){if(!rendered.current||busy||!left)return;setBusy(true);try{const r=await serverVideo(rendered.current,true);setReport(r.report);}catch(e){setNotice(issue(e));}finally{setBusy(false);}}
  async function retryConversion(){if(!retryMp4.current||busy)return;setBusy(true);try{const r=await serverVideo(retryMp4.current);const old=url;const next=URL.createObjectURL(r.file);setUrl(next);setExt("mp4");rendered.current=r.file;retryMp4.current=null;setReport(r.report);setNotice("MP4 ready.");setTimeout(()=>URL.revokeObjectURL(next),300000);URL.revokeObjectURL(old);}catch(e){setNotice(issue(e));}finally{setBusy(false);}}
  async function save(project:boolean){
    if(lock.current)return;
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
      <button type="button" disabled={at===0||busy} onClick={()=>{cursor(at-1);select(0);}}>Undo</button>
      <button type="button" disabled={at===history.length-1||busy} onClick={()=>{cursor(at+1);select(0);}}>Redo</button>
      <button type="button" disabled={busy} onClick={()=>save(false)}>Save copy</button>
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
          {url&&isCurrent&&ext==="webm"&&left&&<button type="button" disabled={busy} onClick={retryConversion}>Retry MP4 conversion</button>}
          {url&&isCurrent&&ext==="mp4"&&left&&!report&&<button type="button" disabled={busy} onClick={review}>Check video quality</button>}
          {ext==="webm"&&url&&<small>WebM preview/export — not the recommended advertising format.</small>}
        </div>}
      {report&&<div className={styles.report} role="status"><strong>Video quality</strong><span>Decoded · {report.audio?"Audio present":"No audio track"}</span><span>{report.blackStarts.length} dark intervals · {report.silenceStarts.length} silent intervals</span><small>{report.bloodshot?`Bloodshot: ${report.bloodshot.cuts.length} cuts`:"Bloodshot unavailable on this render worker."}</small></div>}
      </section>
      <aside className={styles.inspector} aria-label="Edit selected scene">
        <div className={styles.tabs} aria-label="Editing panels">{(["scene","audio","finish"] as const).map(t=><button key={t} type="button" aria-pressed={tab===t} onClick={()=>setTab(t)}>{t==="scene"?"Scene":t==="audio"?"Audio":"Finish"}</button>)}</div>
        <div className={styles.panel} data-panel="scene" data-active={tab==="scene"}><h2>Scene {selected+1}</h2>
        {shot&&<>
          <p>{shot.view?viewLabels[shot.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"} · {seconds(shot.seconds)}</p>
          <div className={styles.actions}><button type="button" disabled={selected===0||busy} onClick={()=>move(-1)}>← Move earlier</button><button type="button" disabled={selected===(edit.doc.shots?.length??0)-1||busy} onClick={()=>move(1)}>Move later →</button></div>
          <label>Caption<textarea key={selected+":"+shot.words} defaultValue={shot.words} maxLength={200} onBlur={e=>{if(e.target.value!==shot.words)doc(shotCaption(edit.doc,selected,e.target.value));}}/></label>
          <small>{item.doc.uploadedVideo?"Captions do not change source audio.":"Changing captions does not change the recorded dialogue."}</small>
          {left&&edit.doc.uploadedVideo&&shot.blob&&<button type="button" disabled={busy} onClick={()=>assist("captions")}>Transcribe clip · 1 concept round</button>}
          {shot.cues?.length&&<button type="button" onClick={()=>setCueDraft(shot.cues!.map((c,i)=>({...c,until:c.until??shot.cues?.[i+1]?.at??shot.seconds})))}>Edit timed captions</button>}
          {cueDraft&&<div className={styles.cues}>{cueDraft.map((cue,i)=><div key={i}><label>Start<input type="number" min="0" max={shot.seconds} step=".01" value={cue.at} onChange={e=>setCueDraft(cueDraft.map((c,j)=>j===i?{...c,at:Number(e.target.value)}:c))}/></label><label>End<input type="number" min="0" max={shot.seconds} step=".01" value={cue.until} onChange={e=>setCueDraft(cueDraft.map((c,j)=>j===i?{...c,until:Number(e.target.value)}:c))}/></label><label>Text<input value={cue.text} onChange={e=>setCueDraft(cueDraft.map((c,j)=>j===i?{...c,text:e.target.value}:c))}/></label></div>)}<button type="button" onClick={()=>{const next=applyCues(edit.doc,selected,cueDraft);if(next===edit.doc){setNotice("Caption times must be ordered and within this clip.");return;}doc(next);setCueDraft(null);}}>Apply captions</button><button type="button" onClick={()=>setCueDraft(null)}>Cancel</button></div>}
          <label>Trim end (seconds)<input key={selected+":"+shot.seconds} type="number" min={minShotSeconds(shot)} max={shot.seconds} step="any" defaultValue={shot.seconds} onBlur={e=>{
            if(e.target.value==="")return;
            const next=trimShot(edit.doc,selected,Number(e.target.value),shot.seconds);
            if(next===edit.doc&&Number(e.target.value)!==shot.seconds){setNotice("Keep the full spoken line. Trim between "+seconds(minShotSeconds(shot))+" and "+seconds(shot.seconds)+".");e.target.value=String(shot.seconds);}
            else if(Number(e.target.value)!==shot.seconds)doc(next);
          }}/></label>
          <small>{item.doc.uploadedVideo?"Trimming cuts picture and source audio together. Undo to restore.":"Trimming cannot cut off measured speech. Undo to restore the original length."}</small>
          {edit.doc.uploadedVideo&&!shot.timedCaptions&&shot.seconds>=2&&<div className={styles.actions}><label>Split at (seconds)<input type="number" min="1" max={shot.seconds-1} step=".1" value={splitAt} onChange={e=>setSplitAt(e.target.value)}/></label><button type="button" disabled={!splitAt||Number(splitAt)<1||Number(splitAt)>shot.seconds-1} onClick={()=>{const next=splitShot(edit.doc,selected,Number(splitAt));doc(next);setSplitAt("");}}>Split clip</button></div>}

        </>}
        </div><div className={styles.panel} data-panel="audio" data-active={tab==="audio"}><h2>Audio mixer</h2>
        {edit.doc.uploadedVideo&&<><label>Source audio · {Math.round(volumeOf(edit.doc.audioMix?.source)*100)}%<input aria-label="Source audio volume" type="range" min="0" max="100" key={"source-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.source)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"source",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"source",Number(e.currentTarget.value)/100))}/></label>
        {shot&&<label>Selected clip audio · {Math.round(volumeOf(shot.sourceGain)*100)}%<input aria-label="Clip audio volume" type="range" min="0" max="100" key={"clip-"+selected+"-"+at} defaultValue={Math.round(volumeOf(shot.sourceGain)*100)} onPointerUp={e=>doc(clipLevel(edit.doc,selected,Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(clipLevel(edit.doc,selected,Number(e.currentTarget.value)/100))}/></label>}</>}
        {edit.doc.shots?.some(s=>s.voice)&&<label>Voice · {Math.round(volumeOf(edit.doc.audioMix?.voice)*100)}%<input aria-label="Voice volume" type="range" min="0" max="100" key={"voice-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.voice)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"voice",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"voice",Number(e.currentTarget.value)/100))}/></label>}
        {edit.doc.music&&<label>Music · {Math.round(volumeOf(edit.doc.audioMix?.music)*100)}%<input aria-label="Music volume" type="range" min="0" max="100" key={"music-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.music)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"music",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"music",Number(e.currentTarget.value)/100))}/></label>}
        </div><div className={styles.panel} data-panel="finish" data-active={tab==="finish"}><h2>Framing</h2>{edit.doc.uploadedVideo&&<><label>Horizontal framing<input type="range" min="0" max="100" aria-label="Horizontal framing" key={"x-"+at} defaultValue={edit.doc.crop[edit.size]?.x??50} onPointerUp={e=>doc({...edit.doc,crop:{...edit.doc.crop,[edit.size]:{x:Number(e.currentTarget.value),y:edit.doc.crop[edit.size]?.y??50,zoom:1}}})} onKeyUp={e=>doc({...edit.doc,crop:{...edit.doc.crop,[edit.size]:{x:Number(e.currentTarget.value),y:edit.doc.crop[edit.size]?.y??50,zoom:1}}})}/></label><label>Vertical framing<input type="range" min="0" max="100" aria-label="Vertical framing" key={"y-"+at} defaultValue={edit.doc.crop[edit.size]?.y??50} onPointerUp={e=>doc({...edit.doc,crop:{...edit.doc.crop,[edit.size]:{x:edit.doc.crop[edit.size]?.x??50,y:Number(e.currentTarget.value),zoom:1}}})} onKeyUp={e=>doc({...edit.doc,crop:{...edit.doc.crop,[edit.size]:{x:edit.doc.crop[edit.size]?.x??50,y:Number(e.currentTarget.value),zoom:1}}})}/></label>{left&&<button type="button" disabled={busy} onClick={()=>assist("reframe")}>Suggest framing · 1 concept round</button>}{frameSuggestion&&<button type="button" onClick={()=>{doc({...edit.doc,crop:{...edit.doc.crop,[edit.size]:frameSuggestion}});setFrameSuggestion(null);}}>Apply framing suggestion</button>}<small>Uses one crop across this format. Review every scene before export.</small></>}<h2>End card</h2>
        {item.doc.uploadedVideo&&<label className={styles.check}><input type="checkbox" checked={edit.doc.ending!==false} onChange={e=>doc({...edit.doc,ending:e.target.checked})}/> Add 3-second end card</label>}
        {edit.doc.ending!==false&&(["headline","cta"] as const).map(role=>{const text=edit.doc.texts.find(t=>t.role===role);return text?<label key={role}>{role==="cta"?"Call to action":"Headline"}<input key={role+":"+text.text} defaultValue={text.text} maxLength={100} onBlur={e=>setText(role,e.target.value)}/></label>:null;})}
        {item.doc.music&&<label className={styles.check}><input type="checkbox" checked={!!edit.doc.music} onChange={e=>doc({...edit.doc,editedTimeline:true,music:e.target.checked?item.doc.music:undefined})}/> Background music</label>}
        <button type="button" disabled={busy||(!item.doc.uploadedVideo&&(!isCurrent||!url||!!error))} onClick={()=>save(true)}>Export HyperFrames project</button>
        </div>
      </aside>
    </div>
    <section className={styles.timeline} aria-label="Shot timeline"><div className={styles.toolbar}><h2>Timeline</h2><button type="button" disabled={busy||at===0} onClick={()=>{record([history[0]]);cursor(0);select(0);}}>Reset edits</button></div>
      <div className={styles.ruler} aria-hidden="true">{Array.from({length:Math.min(7,Math.ceil(timelineSeconds(edit.doc)/5)+1)},(_,i)=><span key={i}>{Math.round(i*timelineSeconds(edit.doc)/Math.min(6,Math.ceil(timelineSeconds(edit.doc)/5)))}s</span>)}</div>
      <div className={styles.scenes}>{edit.doc.shots?.map((s,i)=><button type="button" key={i} aria-pressed={selected===i} disabled={busy} className={styles.scene} style={{flexGrow:s.seconds,flexBasis:Math.max(96,s.seconds*18)}} onClick={()=>seek(i)}><strong>{i+1} · {s.view?viewLabels[s.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"}</strong><span>{seconds(s.seconds)}</span><TimelineThumb blob={s.blob||edit.doc.media?.poster} start={s.sourceStart}/><span>{s.words||"No caption"}</span></button>)}{edit.doc.ending!==false&&<div className={styles.end}><b>End card</b><span>3s</span></div>}</div>
      <div className={styles.tracks} aria-label="Audio timeline"><div className={styles.track}><span>{edit.doc.uploadedVideo?"Source audio":"Mixed audio"}</span><div className={styles.wave} aria-label={wave.length?"Audio waveform":"Audio waveform unavailable"}>{wave.map((n,i)=><i key={i} style={{height:Math.max(2,n*100)+"%"}}/>)}</div></div>{edit.doc.shots?.some(s=>s.voice)&&<div className={styles.track}><span>Narration</span><div className={styles.blocks}>{edit.doc.shots.map((s,i)=><i key={i} style={{flexGrow:s.seconds,opacity:s.voice?1:.15}}/>)}</div></div>}{edit.doc.music&&<div className={styles.track}><span>Music</span><div className={styles.blocks}><i style={{flexGrow:1}}/></div></div>}</div>
      <form className={styles.command} onSubmit={e=>{e.preventDefault();const result=editCommand(edit.doc,selected,command);doc(result.doc);setNotice(result.message);setCommand("");select(0);}}><label htmlFor="videoCommand">Quick edit by message</label><div className={styles.actions}><input id="videoCommand" value={command} onChange={e=>setCommand(e.target.value)} placeholder="e.g. Split at 5 seconds" maxLength={240}/><button type="submit" disabled={!command.trim()}>Apply edit</button></div><small>Supported local editing commands; no AI generation or credits.</small>{left&&<button type="button" disabled={busy||!command.trim()} onClick={()=>assist("command")}>Assist · 1 concept round</button>}{suggestion&&<div className={styles.actions}><span>{suggestion}</span><button type="button" onClick={()=>{const r=editCommand(edit.doc,selected,suggestion);doc(r.doc);setNotice(r.message);setSuggestion("");}}>Confirm suggested edit</button></div>}</form>
      <small>Edits use existing footage. No AI credits. The original ad is preserved when you save a copy.</small>
      {notice&&<p role="status">{notice}</p>}
    </section>
  </div>;
}
