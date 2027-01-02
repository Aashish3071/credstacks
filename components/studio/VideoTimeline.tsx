"use client";
import {useEffect,useRef,useState} from "react";
import {imageSizes,type Doc,type Size} from "@/lib/studio/doc";
import {MAX_CAPTION,moveShot,shotCaption,minShotSeconds,trimShot,timelineSeconds,splitShot,audioLevel,clipLevel,editCommand,volumeOf} from "@/lib/studio/video-edit";
import {clipSound,exportVideo,looksOf,speechOf,stillsAt,videoThumbnail} from "@/lib/studio/media";
import {getBlob} from "@/lib/studio/store";
import {lookAt,spokenWords} from "@/lib/studio/api";
import {type Item} from "@/lib/studio/store";
import {viewLabels} from "@/lib/studio/ugc";
import {go,useStudio} from "./Studio";
import styles from "./VideoTimeline.module.css";
import {HyperframesPreview} from "./HyperframesPreview";
import {StylePicker} from "./StylePicker";
import {addEffects,clearEffects,hasEffects,moves,popRepeats,setEffects,sounds,MAX_POP,type Move,type Sound} from "@/lib/studio/effects";
import {editStyles,setEditStyle,styleOf,withSpokenWords,type StyleId} from "@/lib/studio/edit-style";
import {autoEdit,cutSilences,loudSpans,pickStyle as styleFor,sceneCuts,signature,splitAtCuts,textBands} from "@/lib/studio/auto-edit";

function TimelineThumb({blob,start=0}:{blob?:string;start?:number}){
  const [url,setUrl]=useState("");
  useEffect(()=>{let active=true,source="";setUrl("");if(blob)getBlob(blob).then(b=>b?videoThumbnail(b,start):null).then(b=>{if(active&&b){source=URL.createObjectURL(b);setUrl(source);}}).catch(()=>{});return()=>{active=false;if(source)URL.revokeObjectURL(source);};},[blob,start]);
  return url?<img className={styles.thumb} src={url} alt=""/>:<span className={styles.clipBar} aria-hidden="true"/>;
}
type Edit={doc:Doc;size:Size};
const issue=(e:unknown)=>e instanceof Error?e.message:"Please try again.";
const seconds=(n:number)=>n.toFixed(1)+"s";
export function VideoTimeline({item}:{item:Item}){
  const {add,draft}=useStudio();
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
  const [command,setCommand]=useState("");
  const [splitAt,setSplitAt]=useState("");
  const [listening,setListening]=useState(false);
  const player=useRef<HTMLVideoElement>(null);
  const lock=useRef(false);
  const shot=edit.doc.shots?.[selected];
  const isCurrent=preview===edit;
  function change(next:Edit){
    if(next.doc===edit.doc&&next.size===edit.size)return;
    record([...history.slice(0,at+1),next]);cursor(at+1);setNotice("");
  }
  function doc(next:Doc){change({...edit,doc:next});}
  const silent=!edit.doc.shots?.some(s=>s.words.trim());
  async function listen(from:Doc){
    const sound=await speechOf(from);
    if(!sound)throw Error("This video has no sound.");
    return withSpokenWords(from,await spokenWords(sound));
  }
  async function captionSpeech(){
    if(lock.current)return;
    lock.current=true;setListening(true);setNotice("");
    try{const next={...edit,doc:await listen(edit.doc)};change(next);if(!live)render(next);setNotice("Captions added. Check them for names and brand words.");}
    catch(e){setNotice(issue(e));}
    finally{lock.current=false;setListening(false);}
  }
  // One tap: a style is painted around the words, so an uploaded clip without captions gets them from its speech first.
  async function pickStyle(id:StyleId|null,accent?:string){
    if(lock.current)return;
    let next=setEditStyle(edit.doc,id,accent),note="";
    if(next===edit.doc)return;
    if(id&&edit.doc.uploadedVideo&&silent){
      lock.current=true;setListening(true);setNotice("");
      try{next=await listen(next);note="Captions were written from the speech. Check them for names and brand words.";}
      catch(e){note=issue(e);}
      finally{lock.current=false;setListening(false);}
    }
    // A style is drawn around the words. With none, it would only add its decoration, so it isn't put on.
    if(id&&!next.shots?.some(s=>s.words.trim())){
      setNotice((note?note+" ":"")+"This style needs words on screen and we couldn’t hear any. Type a caption for a scene, then pick the style again.");
      return;
    }
    const styled={...edit,doc:next};
    change(styled);setNotice(note);
    if(id){render(styled);setLive(false);}else if(!live)render(styled);
  }
  // Auto: the studio edits the video itself. An uploaded clip is listened to, its pauses cut and its captions written;
  // a generated one already has its words. Then a style that suits the words goes on. One undo takes it all back.
  async function autoStyle(){
    if(lock.current)return;
    lock.current=true;setListening(true);setNotice("Watching and listening to your video…");
    let next=edit.doc,captionsOnScreen=false;const notes:string[]=[];let aiStyle:StyleId|null|undefined,aiWhy="";
    try{
      if(edit.doc.uploadedVideo){
        // Look first: scene changes and words already on screen. All of this runs on this device.
        const looks=await looksOf(edit.doc).catch(()=>[]);
        const sample=looks.filter((_,i)=>i%Math.max(1,Math.floor(looks.length/8))===0).slice(0,8).map(l=>l.frame);
        const onScreen=textBands(sample);
        const cuts=sceneCuts(looks.map(l=>({at:l.at,sig:signature(l.frame)})));
        next=splitAtCuts(next,cuts);
        if(next.shots!.length>edit.doc.shots!.length)notes.push("Split it into "+next.shots!.length+" scenes where the picture changes.");
        // Then listen. Without the words, pauses are still found from the sound alone.
        let heard:{text:string;start:number;end:number}[]|null=null,why="";
        try{const sound=await speechOf(next);if(sound)heard=await spokenWords(sound);}
        catch(e){why=issue(e);}
        if(heard?.length){
          const done=autoEdit(next,heard);next=done.doc;
          if(done.cut)notes.push("Cut "+done.cut.toFixed(1)+" seconds of pauses.");
        }else{
          const sound=await clipSound(next).catch(()=>null);
          const trimmed=sound?cutSilences(next,loudSpans(sound.getChannelData(0),sound.sampleRate)):null;
          if(trimmed?.cut){next=trimmed.doc;notes.push("Cut "+trimmed.cut.toFixed(1)+" seconds of pauses.");}
          if(!sound)notes.push("The video has no sound, so there is nothing to caption.");
          else if(why)notes.push("We couldn’t write captions from the speech here ("+why.replace(/\.$/,"")+").");
        }
        // Then the AI watches: a few frames and what was said. It can overrule the device's guess about words on
        // screen, drop blank or botched scenes and pick the style. Without it, the rules below decide.
        const total=next.shots!.reduce((n,x)=>n+x.seconds,0);
        let from=0;const scenes=next.shots!.map(x=>{const a=from;from+=x.seconds;return {from:a,to:from,said:x.words};});
        const look=await stillsAt(next,[0.06,0.18,0.3,0.42,0.54,0.66,0.78,0.9].map(f=>f*total))
          .then(frames=>frames.length?lookAt({seconds:total,scenes,frames,foundText:onScreen.length>0}):null).catch(()=>null);
        if(look){
          aiStyle=look.style;aiWhy=look.why;
          if(look.onScreenText&&!onScreen.length)onScreen.push("bottom");
          if(!look.onScreenText)onScreen.length=0;
          // A scene where something is said always stays; only silent ones can go.
          const keep=look.keep.map((k,i)=>k||!!next.shots![i]?.words.trim());
          if(keep.some(k=>!k)&&keep.length===next.shots!.length){
            const dropped=next.shots!.filter((_,i)=>!keep[i]).reduce((n,x)=>n+x.seconds,0);
            next={...next,editedTimeline:true,shots:next.shots!.filter((_,i)=>keep[i])};
            notes.push("Left out "+dropped.toFixed(1)+" seconds that didn’t show anything useful.");
          }
        }
        if(onScreen.length){
          captionsOnScreen=true;
          // The clip shows its own words; ours would sit on top of them.
          next={...next,shots:next.shots!.map(s=>{const {line:_l,cues:_c,...plain}=s;void _l;void _c;return {...plain,words:""};})};
          notes.push("Your video already has words on screen, so we kept them and added no captions or style.");
        }
      }
      const words=(next.shots??[]).map(s=>s.words).join(" ").trim();
      const id=!words?null:aiStyle!==undefined&&aiStyle!==null?aiStyle:styleFor(words,(next.shots??[]).reduce((n,s)=>n+s.seconds,0));
      if(id){next=setEditStyle(next,id);notes.push("Wrote the captions and chose "+editStyles.find(s=>s.id===id)!.label+(aiWhy?": "+aiWhy.replace(/\.$/,""):"")+". Check names and brand words, or try another style below.");}
      else if(!notes.some(n=>n.includes("words on screen")))notes.push("No words to style, so the video is left plain. Type a caption to add a style.");
      if(edit.doc.uploadedVideo){next=addEffects(next,captionsOnScreen);notes.push("Added camera moves and sound effects"+(next.shots?.some(s=>s.fx?.pop)?", and a pop-up card":"")+". Change them under Adjust the edits.");}
    }catch(e){notes.push(issue(e)+" Type a caption for a scene, then pick a style.");}
    finally{lock.current=false;setListening(false);}
    if(next!==edit.doc){const styled={...edit,doc:next};change(styled);render(styled);setLive(false);}
    setNotice(notes.join(" "));
  }
  // A style chosen on the Edit a video page goes on once, when the video opens.
  useEffect(()=>{
    const chosen=draft.current?.editStyle;
    if(!chosen)return;
    draft.current={...draft.current!,editStyle:undefined};
    void (chosen==="auto"?autoStyle():pickStyle(chosen));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  function seek(i:number){
    select(i);setSplitAt("");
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
  async function save(){
    if(lock.current||(!item.doc.uploadedVideo&&(!isCurrent||!url||error)))return;
    lock.current=true;setBusy(true);setNotice("");
    try{
      const copy=await add({name:(item.name.slice(0,48)+" · Edited"),kind:"video",status:"ready",doc:edit.doc,size:edit.size,parentId:item.id,note:item.note,made:item.made});
      go("edit-"+copy.id);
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
      <button type="button" disabled={busy||(!item.doc.uploadedVideo&&(!isCurrent||!url||!!error))} onClick={save}>Save copy</button>
    </div></header>
    <StylePicker doc={edit.doc} size={edit.size} scene={selected} busy={busy||listening} listening={listening} onPick={pickStyle}/>
    {notice&&<p role="status" className={styles.notice}>{notice}</p>}
    <section className={styles.canvas} aria-label="Video preview">
      {live?<><HyperframesPreview doc={edit.doc} size={edit.size} seek={seekRequest}/>{styleOf(edit.doc)&&<p role="status">Make the video file to see the {styleOf(edit.doc)!.label} style.</p>}{hasEffects(edit.doc)&&<p role="status">Camera moves, sounds and pop-ups show in the video file.</p>}</>:url?<video controls playsInline src={url} ref={player} onError={()=>setError("Video playback failed on this device.")}/>:<div className={styles.placeholder}><p role="status">{error?"Preview unavailable":status}</p></div>}
      {!live&&error&&<p role="alert">{error}</p>}
      {!live&&!isCurrent&&<p role="status">You changed the video. Update it before downloading.</p>}
      <div className={styles.actions}>
        {live?<button type="button" className={styles.primary} disabled={busy||listening} onClick={()=>{render(edit);setLive(false);}}>Make the video file</button>
        :url&&isCurrent&&!error?<a className={styles.download} href={url} download={"credstacks-"+edit.size.replace(":","x")+"."+ext}>Download {ext.toUpperCase()}</a>
        :(error||!isCurrent)&&<button type="button" className={styles.primary} disabled={busy} onClick={()=>{if(isCurrent)retry(n=>n+1);else render(edit);}}>{isCurrent?"Try again":"Update video"}</button>}
      </div>
    </section>
    {edit.doc.uploadedVideo&&<details className={styles.more} inert={listening}><summary>Adjust the edits: camera, sounds and pop-ups</summary>
      <div className={styles.effects}>
        <div className={styles.actions}>
          <button type="button" disabled={busy||listening} onClick={()=>doc(addEffects(edit.doc,silent))}>{hasEffects(edit.doc)?"Redo the effects":"Add effects"}</button>
          <button type="button" disabled={busy||!hasEffects(edit.doc)} onClick={()=>doc(clearEffects(edit.doc))}>Remove all effects</button>
        </div>
        {edit.doc.shots?.map((s,i)=><fieldset key={i}><legend>Scene {i+1} · {seconds(s.seconds)}{s.words?" · "+s.words.slice(0,40):""}</legend>
          <label>Camera<select value={s.fx?.move??"none"} onChange={e=>doc(setEffects(edit.doc,i,{move:e.target.value as Move}))}>{moves.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
          <label>Sound<select value={s.fx?.sound??"none"} onChange={e=>doc(setEffects(edit.doc,i,{sound:e.target.value as Sound}))}>{sounds.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
          <label>Pop-up text<input key={i+":"+(s.fx?.pop??"")} defaultValue={s.fx?.pop??""} maxLength={MAX_POP} placeholder="None" onBlur={e=>{const pop=e.target.value.trim();if(pop!==(s.fx?.pop??""))doc(setEffects(edit.doc,i,{pop}));}}/>{popRepeats(edit.doc,s)&&<small>This style already shows the number large, so no card is added.</small>}</label>
          <button type="button" disabled={busy||edit.doc.shots!.length<2} onClick={()=>{doc({...edit.doc,editedTimeline:true,shots:edit.doc.shots!.filter((_,n)=>n!==i)});select(0);}}>Remove scene</button>
        </fieldset>)}
      </div>
    </details>}
    <details className={styles.more} inert={listening}><summary>More editing: scenes, captions, sound and size</summary>
    <div className={styles.workspace}>
      <aside className={styles.inspector} aria-label="Edit selected scene">
        <label>Size<select value={edit.size} onChange={e=>change({...edit,size:e.target.value as Size})}>{imageSizes.map(s=><option key={s.id} value={s.id}>{s.label} · {s.id}</option>)}</select></label>
        <p>Total length {seconds(timelineSeconds(edit.doc))}</p>
        <h2>Scene {selected+1}</h2>
        {shot&&<>
          <p>{shot.view?viewLabels[shot.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"} · {seconds(shot.seconds)}</p>
          <div className={styles.actions}><button type="button" disabled={selected===0||busy} onClick={()=>move(-1)}>← Move earlier</button><button type="button" disabled={selected===(edit.doc.shots?.length??0)-1||busy} onClick={()=>move(1)}>Move later →</button></div>
          <label>Caption<textarea key={selected+":"+shot.words} defaultValue={shot.words} maxLength={MAX_CAPTION} onBlur={e=>{if(e.target.value!==shot.words)doc(shotCaption(edit.doc,selected,e.target.value));}}/></label>
          {edit.doc.uploadedVideo&&<button type="button" disabled={busy||listening} onClick={captionSpeech}>{listening?"Listening…":"Write captions from speech"}</button>}
          <small>{item.doc.uploadedVideo?"Captions do not change source audio.":"Changing captions does not change the recorded dialogue."}</small>
          <label>Trim end (seconds)<input key={selected+":"+shot.seconds} type="number" min={minShotSeconds(shot)} max={shot.seconds} step="any" defaultValue={shot.seconds} onBlur={e=>{
            if(e.target.value==="")return;
            const next=trimShot(edit.doc,selected,Number(e.target.value),shot.seconds);
            if(next===edit.doc&&Number(e.target.value)!==shot.seconds){setNotice("Keep the full spoken line. Trim between "+seconds(minShotSeconds(shot))+" and "+seconds(shot.seconds)+".");e.target.value=String(shot.seconds);}
            else if(Number(e.target.value)!==shot.seconds)doc(next);
          }}/></label>
          <small>{item.doc.uploadedVideo?"Trimming cuts picture and source audio together. Undo to restore.":"Trimming cannot cut off measured speech. Undo to restore the original length."}</small>
          {edit.doc.uploadedVideo&&shot.seconds>=2&&<div className={styles.actions}><label>Split at (seconds)<input type="number" min="1" max={shot.seconds-1} step=".1" value={splitAt} onChange={e=>setSplitAt(e.target.value)}/></label><button type="button" disabled={!splitAt||Number(splitAt)<1||Number(splitAt)>shot.seconds-1} onClick={()=>{const next=splitShot(edit.doc,selected,Number(splitAt));doc(next);setSplitAt("");}}>Split clip</button></div>}

        </>}
        <h2>Audio mixer</h2>
        {edit.doc.uploadedVideo&&<><label>Source audio · {Math.round(volumeOf(edit.doc.audioMix?.source)*100)}%<input aria-label="Source audio volume" type="range" min="0" max="100" key={"source-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.source)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"source",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"source",Number(e.currentTarget.value)/100))}/></label>
        {shot&&<label>Selected clip audio · {Math.round(volumeOf(shot.sourceGain)*100)}%<input aria-label="Clip audio volume" type="range" min="0" max="100" key={"clip-"+selected+"-"+at} defaultValue={Math.round(volumeOf(shot.sourceGain)*100)} onPointerUp={e=>doc(clipLevel(edit.doc,selected,Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(clipLevel(edit.doc,selected,Number(e.currentTarget.value)/100))}/></label>}</>}
        {edit.doc.shots?.some(s=>s.voice)&&<label>Voice · {Math.round(volumeOf(edit.doc.audioMix?.voice)*100)}%<input aria-label="Voice volume" type="range" min="0" max="100" key={"voice-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.voice)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"voice",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"voice",Number(e.currentTarget.value)/100))}/></label>}
        {edit.doc.music&&<label>Music · {Math.round(volumeOf(edit.doc.audioMix?.music)*100)}%<input aria-label="Music volume" type="range" min="0" max="100" key={"music-"+at} defaultValue={Math.round(volumeOf(edit.doc.audioMix?.music)*100)} onPointerUp={e=>doc(audioLevel(edit.doc,"music",Number(e.currentTarget.value)/100))} onKeyUp={e=>doc(audioLevel(edit.doc,"music",Number(e.currentTarget.value)/100))}/></label>}
        <h2>End card</h2>
        {item.doc.uploadedVideo&&<label className={styles.check}><input type="checkbox" checked={edit.doc.ending!==false} onChange={e=>doc({...edit.doc,ending:e.target.checked})}/> Add 3-second end card</label>}
        {edit.doc.ending!==false&&(["headline","cta"] as const).map(role=>{const text=edit.doc.texts.find(t=>t.role===role);return text?<label key={role}>{role==="cta"?"Call to action":"Headline"}<input key={role+":"+text.text} defaultValue={text.text} maxLength={100} onBlur={e=>setText(role,e.target.value)}/></label>:null;})}
        {item.doc.music&&<label className={styles.check}><input type="checkbox" checked={!!edit.doc.music} onChange={e=>doc({...edit.doc,editedTimeline:true,music:e.target.checked?item.doc.music:undefined})}/> Background music</label>}
      </aside>
    <section className={styles.timeline} aria-label="Shot timeline"><div className={styles.toolbar}><h2>Timeline</h2><button type="button" disabled={busy||at===0} onClick={()=>{record([history[0]]);cursor(0);select(0);}}>Reset edits</button></div>
      <div className={styles.ruler} aria-hidden="true">{Array.from({length:Math.min(7,Math.ceil(timelineSeconds(edit.doc)/5)+1)},(_,i)=><span key={i}>{Math.round(i*timelineSeconds(edit.doc)/Math.min(6,Math.ceil(timelineSeconds(edit.doc)/5)))}s</span>)}</div>
      <div className={styles.scenes}>{edit.doc.shots?.map((s,i)=><button type="button" key={i} aria-pressed={selected===i} className={styles.scene} style={{flexGrow:s.seconds,flexBasis:Math.max(96,s.seconds*18)}} onClick={()=>seek(i)}><strong>{i+1} · {s.view?viewLabels[s.view]:item.doc.uploadedVideo?"Uploaded clip":"Product shot"}</strong><span>{seconds(s.seconds)}</span><TimelineThumb blob={s.blob||edit.doc.media?.poster} start={s.sourceStart}/><span>{s.words||"No caption"}</span></button>)}{edit.doc.ending!==false&&<div className={styles.end}><b>End card</b><span>3s</span></div>}</div>
      <form className={styles.command} onSubmit={e=>{e.preventDefault();const result=editCommand(edit.doc,selected,command);doc(result.doc);setNotice(result.message);setCommand("");select(0);}}><label htmlFor="videoCommand">Quick edit by message</label><div className={styles.actions}><input id="videoCommand" value={command} onChange={e=>setCommand(e.target.value)} placeholder="e.g. Split at 5 seconds" maxLength={240}/><button type="submit" disabled={!command.trim()}>Apply edit</button></div><small>Supported local editing commands; no AI generation or credits.</small></form>
      <small>Edits use existing footage. No AI credits. The original ad is preserved when you save a copy.</small>
    </section>
    </div>
    </details>
  </div>;
}
