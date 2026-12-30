"use client";

import { useEffect, useRef, useState } from "react";
import { frames } from "@/lib/studio/api";
import { estimate, type Project } from "@/lib/studio/project";
import { cast, creatorNames, pace } from "@/lib/studio/intelligence";
import { readConcept, spoken, type Concept, type Shot } from "@/lib/studio/story";
import { goals, langs } from "@/lib/studio/recipes";
import { talks, viewLabels } from "@/lib/studio/ugc";
import type { Item } from "@/lib/studio/store";
import { BlobImg } from "./BrandPage";
import { SymbolIcon } from "./Symbol";

type Stage=NonNullable<Project["stage"]>;
type Props={
  initial:Project; saved:Item[]; enabled:boolean; balance:number;
  persist:(p:Project)=>Promise<void>; generate:(p:Project)=>Promise<void>;
  editBrief:(p:Project)=>void;
};
const headings={concept:"Choose a concept",creator:"Choose a creator",board:"Storyboard",review:"Review your ad"};
const parents={concept:"Edit brief",creator:"Concepts",board:"Creator",review:"Storyboard"};
function Pencil(){
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21l5-1L21 7q2-2-4-5L4 15zM14 5l5 5"/></svg>;
}
function Listen({line,lang}:{line:string;lang:string}){
  const [playing,toggle]=useState(false);
  const [issue,warn]=useState("");
  useEffect(()=>()=>{window.speechSynthesis?.cancel();},[]);
  function play(){
    if(!window.speechSynthesis) return warn("Device speech is unavailable.");
    window.speechSynthesis.cancel();
    if(playing){toggle(false);return;}
    const speech=new SpeechSynthesisUtterance(line);
    speech.lang=lang==="hi"?"hi-IN":"en-IN";
    speech.onend=()=>toggle(false);
    speech.onerror=e=>{toggle(false);if(!["canceled","interrupted"].includes(e.error))warn("Voice preview unavailable on this device.");};
    warn("");toggle(true);window.speechSynthesis.speak(speech);
  }
  return <span><button onClick={play}>{playing?"■ Stop":"▷ Listen"}</button>{issue && <small role="status">{issue}</small>}</span>;
}
const shotName=(s:Shot,i:number)=>!i?"Hook":s.view==="application"?"Product demo":s.view==="in-hand"?"Show in hand":"To camera";
function range(shots:Shot[],i:number){
  const start=shots.slice(0,i).reduce((t,s)=>t+s.seconds,0);
  return start+"–"+(start+shots[i].seconds)+"s";
}

export function UgcDirector({initial,saved,enabled,balance,persist,generate,editBrief}:Props){
  const [p,update]=useState(initial);
  const savedProject=useRef(initial);
  const [position,move]=useState(0);
  const [index,select]=useState(-1);
  const [draft,change]=useState<Shot>();
  const [busy,work]=useState("");
  const [error,fail]=useState("");
  const [frame,show]=useState(0);
  const title=useRef<HTMLHeadingElement>(null);
  const lock=useRef(false);
  const {pack,concepts,selected}=p;
  const stage=p.stage ?? "concept";
  const c=concepts[selected];
  const quote=estimate(c,balance);
  const creator=saved.find(i=>i.id===c.reuse);
  const name=creator?.name ?? c.creator ?? "Custom";
  const cta=c.cta || goals.find(g=>g.id===pack.goal)!.cta[pack.lang];
  const custom=p.mode==="custom";
  const errorBox=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{title.current?.focus({preventScroll:true});window.scrollTo(0,0);},[stage,index]);
  useEffect(()=>{if(error) errorBox.current?.focus();},[error]);
  function withConcept(patch:Partial<Concept>,manual=true):Project{
    return {...p,mode:manual?"custom":p.mode,concepts:concepts.map((x,i)=>i===selected?{...x,...patch}:x)};
  }
  function patch(patch:Partial<Concept>){fail("");update(withConcept(patch));}
  function edit(i:number){select(i);move(i);change(c.shots[i]);fail("");}
  function cancel(){select(-1);change(undefined);fail("");}
  async function next(to:Stage,source=p,action:"save"|"film"|"frames"="save"){
    if(lock.current)return;
    lock.current=true;
    fail("");work(action==="film"?"Submitting video…":action==="frames"?"Creating scene previews…":"Saving…");
    try {
      const nextProject={...source,stage:to,updated:Date.now(),concepts:[...source.concepts]};
      const chosen=source.concepts[source.selected];
      const checked=readConcept(chosen,pack,undefined,{voice:true,presenter:true});
      if(!checked && (chosen.presenter?.trim().length??0)<20) throw Error("Describe the creator in at least 20 characters or choose a portrait.");
      if(!checked) throw Error("Check the creator description and script. Include a talking shot and a hands-on demonstration.");
      if(chosen.cta!==undefined && checked.cta!==chosen.cta.trim())throw Error("Check the end card text and language.");
      nextProject.concepts[source.selected]=checked;
      if(action==="frames")checked.frames=await frames(pack,checked);
      await persist(nextProject);
      savedProject.current=nextProject;
      update(nextProject);cancel();show(0);
      if(action==="film") await generate(nextProject);
    } catch(e){fail(e instanceof Error?e.message:"Couldn’t save. Try again.");}
    finally{work("");lock.current=false;}
  }
  function back(){
    if(draft)return cancel();
    if(stage==="concept")return editBrief(p);
    if(stage==="creator" && (c.presenter?.trim().length??0)<20){
      update({...p,stage:"concept",concepts:concepts.map((item,i)=>i===selected?savedProject.current.concepts[i]:item)});
      fail("");return;
    }
    void next(stage==="review"?"board":stage==="board"?"creator":"concept");
  }
  function saveScene(){
    if(!draft)return;
    const line=spoken(draft.line,pack);
    if(!line)return fail("Use up to 24 words in the selected language, with supplied facts and no personal testimonials.");
    if(draft.action.trim().length<15 || draft.setting.trim().length<15 || (draft.camera?.trim().length??0)<8)return fail("Describe the action and setting in at least 15 characters each, and the camera in at least 8.");
    const ordered=c.shots.slice();
    ordered.splice(index,1);
    ordered.splice(position,0,{...draft,line,words:line.slice(0,70),talk:talks(draft.view)});
    const shots=pace(ordered);
    const opening=shots[0].line??shots[0].words;
    void next("board",withConcept({shots,frames:undefined,...(index===0||position===0?{hook:opening.split(/\s+/).slice(0,8).join(" ").slice(0,70),preview:undefined}:{})}));
  }
  function thumb(i:number){
    const id=c.frames?.[i] ?? (i===c.shots.length?pack.photo:i===0?c.preview:talks(c.shots[i]?.view)?c.holding:undefined);
    if(id)return <BlobImg key={id} id={id} alt=""/>;
    if(c.creator && talks(c.shots[i]?.view))return <img src={"/studio/"+c.creator+".webp"} alt=""/>;
    return <BlobImg id={creator?.doc.presenterPhoto && talks(c.shots[i]?.view)?creator.doc.presenterPhoto:pack.photo} alt=""/>;
  }
  const frameButton=<button className="uSecondary" onClick={()=>next(stage,p,"frames")}>{c.frames?"Refresh scene previews":"Preview all scenes"}</button>;
  const options=(values:string[])=>values.map(v=><option key={v}>{v}</option>);
  return <section className="ugc" data-stage={stage}>
    <fieldset disabled={!!busy}>
      <div className="uLine"><button onClick={back}>‹ {draft?"Storyboard":parents[stage]}</button>
        {!draft && <div className="ugcModes" role="group" aria-label="Workflow">
          <button aria-pressed={!custom} onClick={()=>update({...p,mode:"auto"})}>Auto</button>
          <button aria-pressed={custom} onClick={()=>update({...p,mode:"custom"})}>Custom</button>
        </div>}
      </div>
      <h1 tabIndex={-1} ref={title}>{draft?"Edit scene "+(index+1):headings[stage]}</h1>
      <p>{draft?range(c.shots,index)+" · "+(talks(draft.view)?"On camera":"Voiceover"):pack.subject+" · 30 sec · 9:16"}</p>
      {draft?<div className="uBody">
        <div className="uPhoto">{thumb(index)}</div>
        <div className="uLine"><b>Script</b><Listen line={draft.line??""} lang={pack.lang}/></div>
        <textarea aria-label="Script" maxLength={160} rows={3} value={draft.line??""} onChange={e=>change({...draft,line:e.target.value})}/>
        <small>Device read-through · Final voice may differ</small>
        <label>Action<textarea maxLength={300} rows={3} value={draft.action} onChange={e=>change({...draft,action:e.target.value})}/></label>
        <b>Camera angle</b>
        <div className="uChoices">{["Eye level","Overhead","Side view"].map((angle,i)=><button key={angle} aria-pressed={draft.camera?.toLowerCase().includes(angle.toLowerCase())??false} onClick={()=>change({...draft,camera:[angle,...(draft.camera?.split(" · ").slice(1).length?draft.camera.split(" · ").slice(1):["Close-up","Steady"])].join(" · ")})}>
          <img src={"/studio/angle"+i+".webp"} alt=""/>{angle}</button>)}</div>
        <label>Camera direction<input maxLength={300} value={draft.camera??""} onChange={e=>change({...draft,camera:e.target.value})}/></label>
        <div className="uPair">{[["Close-up","Medium","Wide","Macro"],["Steady","Handheld","Slow push","Pan","Tracking"]].map((list,i)=>
          <select key={i} aria-label={i?"Camera movement":"Framing"} value={list.find(v=>draft.camera?.includes(v))??""} onChange={e=>{
            const camera=draft.camera??"";
            const prev=list.find(v=>camera.includes(v));
            change({...draft,camera:prev?camera.replace(prev,e.target.value):camera+" · "+e.target.value});
          }}><option disabled value="">{i?"Movement":"Framing"}</option>{options(list)}</select>)}</div>
        <label>Setting<input value={draft.setting} maxLength={300} onChange={e=>change({...draft,setting:e.target.value})}/></label>
        <label>Lighting<input value={draft.light??""} maxLength={300} onChange={e=>change({...draft,light:e.target.value})}/></label>
        <div className="uPair"><label>Shot type<select value={draft.view} onChange={e=>change({...draft,view:e.target.value as Shot["view"]})}>
          {(["speaker","in-hand","application"] as const).map(v=><option value={v} key={v}>{viewLabels[v]}</option>)}</select></label>
          <label>Target length<select value={draft.seconds} onChange={e=>change({...draft,seconds:Number(e.target.value)})}>{Array.from({length:9},(_,n)=><option key={n} value={n+4}>{n+4} sec</option>)}</select></label></div>
        <label>Scene position<select value={position} onChange={e=>move(Number(e.target.value))}>{c.shots.map((_,i)=><option key={i} value={i}>{i+1}{i===0?" · Opening hook":""}</option>)}</select></label>
        <small>Timing adjusts across scenes to fit the voice and 30-second ad.</small>
        <button className="uPrimary" onClick={saveScene}>Save scene →</button>
      </div>:stage==="concept"?<div className="uBody">
        {concepts.map((idea,i)=><button className="uConcept" key={i} aria-pressed={i===selected} onClick={()=>update({...p,selected:i})}>
          <BlobImg key={idea.preview??pack.photo} id={idea.preview??pack.photo} alt=""/>
          <span><strong>{idea.title}</strong>“{idea.shots[0].line}”<small>{idea.plot}</small></span>
        </button>)}
        <small>{c.preview?"Illustrative previews":"Original product photo"} · Estimated video cost {quote.credits} credits</small>
        <button className="uPrimary" onClick={()=>next(custom?"creator":"review")}>{custom?"Choose creator":"Review recommended ad"} →</button>
        {!custom && <button className="uSecondary" onClick={()=>next("creator")}>Choose creator</button>}
      </div>:stage==="creator"?<div className="uBody">
        <div className="uChoices">{creatorNames.map(person=><button key={person} aria-pressed={person===c.creator&&!c.reuse} onClick={()=>{
          if(person===c.creator&&!c.reuse)return;
          patch({creator:person,presenter:cast[person],voice:person==="Daniel"?"male":"female",reuse:undefined,holding:undefined,frames:undefined,preview:undefined});
        }}><img src={"/studio/"+person+".webp"} alt=""/>{person}</button>)}</div>
        <div className="uPhoto uPortrait">{c.holding?<BlobImg key={c.holding} id={c.holding} alt={name}/>:creator?.doc.presenterPhoto?<BlobImg key={creator.id} id={creator.doc.presenterPhoto} alt={name}/>:c.creator&&!creator?<img src={"/studio/"+c.creator+".webp"} alt={name}/>:<p>{name} · Preview available with scene previews</p>}</div>
        <button className="uSecondary" onClick={()=>patch({creator:undefined,reuse:undefined,presenter:"",holding:undefined,frames:undefined,preview:undefined})}>Describe a different creator</button>
        {!c.creator&&!c.reuse&&<label>Fictional adult creator<textarea maxLength={300} placeholder="Appearance, clothing and speaking style" value={c.presenter??""} onChange={e=>patch({presenter:e.target.value,frames:undefined,holding:undefined,preview:undefined})}/></label>}
        {saved.length>0&&<label>Saved creator and voice<select value={c.reuse??""} onChange={e=>patch({reuse:e.target.value||undefined,frames:undefined,holding:undefined,preview:undefined})}><option value="">New creator</option>{saved.map(x=><option value={x.id} key={x.id}>{x.name}</option>)}</select></label>}
        <div className="uPair">
          {!c.reuse&&<label>Voice<select value={c.voice} onChange={e=>patch({voice:e.target.value as Concept["voice"]})}><option value="female">Female</option><option value="male">Male</option></select></label>}
          <label>Delivery<input maxLength={80} value={c.delivery??"Conversational"} onChange={e=>patch({delivery:e.target.value})}/></label>
        </div>
        <div className="uLine"><small>Device voice sample</small><Listen line={c.shots[0].line??""} lang={pack.lang}/></div>
        <button className="uPrimary" onClick={()=>next("board")}>Review storyboard →</button>
      </div>:stage==="board"?<div className="uBody">
        <div className="uLine"><b>{c.title} · {name}</b><button onClick={()=>next("creator")}>Change creator</button></div>
        {c.shots.map((s,i)=><button className="uShot" key={i} onClick={()=>edit(i)}>
          <span>{thumb(i)}</span><span><b>{range(c.shots,i)} · {shotName(s,i)}</b>“{s.line}”<small>{s.camera}</small></span><Pencil/>
        </button>)}
        <div className="uShot"><span>{thumb(c.shots.length)}</span><label>27–30s · End card<input aria-label="Call to action" maxLength={35} value={c.cta??cta} onChange={e=>patch({cta:e.target.value})}/></label></div>
        {frameButton}
        <small>{c.frames?"Illustrative frames. Check the final video before publishing.":"Reference images only. Scene previews use a limited AI planning round."}</small>
        <button className="uPrimary" onClick={()=>next("review")}>Review ad →</button>
      </div>:<div className="uBody">
        <div className="uPhoto">{thumb(frame)}<small>{frame===c.shots.length?"End card":c.frames?"Storyboard preview":"Reference image"}</small></div>
        <div className="uStrip">{[...c.shots,null].map((s,i)=><button key={i} aria-label={s?"Preview scene "+(i+1):"End card"} aria-pressed={i===frame} onClick={()=>show(i)}>{thumb(i)}</button>)}</div>
        <p>{c.shots[frame]?.line??cta}</p>
        {!c.frames&&<>{frameButton}<small>Scene previews use a limited AI planning round.</small></>}
        <button className="uLine" onClick={()=>next("creator")}><b>Creator</b><span>{name} <Pencil/></span></button>
        <button className="uLine" onClick={()=>next("board")}><b>Script & shots</b><span>{c.shots.length+1} scenes <Pencil/></span></button>
        <label className="uLine">Captions · {langs.find(l=>l.id===pack.lang)?.label}<input type="checkbox" checked={c.captions!==false} onChange={e=>patch({captions:e.target.checked})}/></label>
        <label>Music<input maxLength={120} placeholder="No music" value={c.music??""} onChange={e=>patch({music:e.target.value})}/></label>
        <small>Describe the instrumental track or clear for no music.</small>
        <div className="uLine"><b>Estimated cost</b><span><SymbolIcon name="coins"/> {quote.credits} credits</span></div>
        <button className="uPrimary" disabled={!!quote.missing||!enabled} onClick={()=>next("review",p,"film")}>Generate video →</button>
        <small>{!enabled?"Generation unavailable":quote.missing?quote.missing+" more credits needed":balance>=100000?"Unlimited credits":(balance-quote.credits)+" credits remaining after generation"}</small>
      </div>}
    </fieldset>
    {busy&&<p role="status">{busy}</p>}
    {error&&<p role="alert" tabIndex={-1} ref={errorBox}>{error}</p>}
  </section>;
}
