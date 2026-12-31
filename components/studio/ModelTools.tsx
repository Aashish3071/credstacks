"use client";

import { useRef, useState } from "react";
import { type Doc, type Size, heightOf, newDoc } from "@/lib/studio/doc";
import { draw, type Assets } from "@/lib/studio/draw";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import { shrink } from "@/lib/studio/media";
import { getBlob, saveBlob, type Item } from "@/lib/studio/store";
import { go, useStudio } from "./Studio";

type Turn = {message:string; answer:string; proposal:string};

async function feedback(body:FormData):Promise<Pick<Turn,"answer"|"proposal">> {
  const response=await fetch("/api/studio/feedback",{method:"POST",body});
  const data=await response.json();
  if(!response.ok) throw Error(data.error || "Feedback unavailable.");
  return data;
}

export function CreativeMemory({value,change,busy,fail}:{
  value:string; change:(value:string)=>void; busy:(on:boolean)=>void; fail:(message:string)=>void
}) {
  const {items}=useStudio();
  const lock=useRef(false);
  const recent=Array.from(new Set(items.filter(i=>i.status==="ready" && i.kind==="image" && i.ask?.brief.complete)
    .sort((a,b)=>b.created-a.created).map(i=>i.doc.media?.blob).filter((id):id is string=>!!id))).slice(0,4);
  if(!recent.length && !value) return null;

  async function analyze() {
    if(lock.current) return;
    lock.current=true;
    busy(true);
    fail("");
    try {
      const body=new FormData();
      body.set("task","memory");
      for(const [index,id] of recent.entries()) {
        const file=await getBlob(id);
        if(file) body.set("recent"+index,await shrink(file,640),"recent.jpg");
      }
      if(!recent.some((_,index)=>body.has("recent"+index))) throw Error("No recent artwork available.");
      change((await feedback(body)).answer.slice(0,1000));
    } catch(e) {fail(e instanceof Error ? e.message : "Recent ads unavailable.");}
    finally {busy(false);lock.current=false;}
  }

  return <details className="csRefine">
    <summary>Explore a different direction</summary>
    <small>Analyze up to four recent model-only images from My ads. Only the editable notes below go into the new image request.</small>
    {!!recent.length && <button type="button" className="btn" onClick={analyze}>Analyze recent ads · 1 concept round</button>}
    <label className="field"><span>Past creative patterns</span>
      <textarea rows={4} value={value} maxLength={1000} onChange={e=>change(e.target.value)}/>
    </label>
    {value && <button type="button" className="link" onClick={()=>change("")}>Clear notes</button>}
  </details>;
}

async function snapshot(doc:Doc,size:Size,assets:Assets) {
  const canvas=document.createElement("canvas");
  canvas.width=1080;
  canvas.height=Math.round(heightOf(size)*10.8);
  const ctx=canvas.getContext("2d");
  if(!ctx) throw Error("Couldn’t read artwork.");
  draw(ctx,canvas.width,doc,size,assets);
  return new Promise<Blob>((resolve,reject)=>canvas.toBlob(file=>file ? resolve(file) : reject(Error("Couldn’t capture artwork.")),"image/jpeg",.94));
}

export function ModelTools({item,doc,size,assets}:{item:Item;doc:Doc;size:Size;assets:Assets|null}) {
  const {add,left}=useStudio();
  const history=useRef<HTMLDivElement>(null);
  const [turns,setTurns]=useState<Turn[]>([]);
  const [message,setMessage]=useState("");
  const [proposal,setProposal]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  const ask=item.ask;
  const complete=ask?.brief.complete;

  async function run(task:"review"|"chat"|"render") {
    if(!ask || !complete || !assets?.media || lock.current) return;
    lock.current=true;
    setBusy(true);
    setError("");
    try {
      if(!left?.on || left.confirm || left.credit<IMAGE_CREDITS) throw Error("Confirm your account and keep one image credit available.");
      const artwork=await snapshot(doc,size,assets);
      const logo=doc.logo || ask.logo;
      if(task==="render") {
        if(!proposal.trim()) return;
        const from=await saveBlob(artwork);
        const blank=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",
          logo:null,media:null,name:"",headline:"",detail:"",cta:""});
        blank.art={integrated:true,position:"bottom",align:"left",scale:1};
        await add({kind:"image",size,status:"working",from,doc:blank,
          name:ask.brief.subject+" · Model-only revision",
          ask:{...ask,logo,brief:{...ask.brief,complete:{size,intent:complete.intent,logo:!!logo,edit:proposal.trim()}}}});
        go("library");
        return;
      }
      const body=new FormData();
      body.set("task",task);
      body.set("artwork",artwork,"finished.jpg");
      body.set("intent",JSON.stringify(complete.intent));
      body.set("subject",ask.brief.subject);
      for(const [key,id] of [["product",ask.photo],["logo",logo]] as const) {
        if(!id) continue;
        const file=await getBlob(id);
        if(file) body.set(key,key==="logo" ? file : await shrink(file,1024),key);
      }
      const question=task==="review" ? "Check product, logo and claims" : message.trim();
      body.set("message",question);
      body.set("conversation",JSON.stringify({history:turns.slice(-4),draft:proposal}));
      const result=await feedback(body);
      setTurns(previous=>[...previous,{message:question,...result}]);
      requestAnimationFrame(()=>{ if(history.current) history.current.scrollTop=history.current.scrollHeight; });
      if(task==="chat") setMessage("");
      if(result.proposal) setProposal(result.proposal);
    } catch(e) {setError(e instanceof Error ? e.message : "Couldn’t process your request.");}
    finally {lock.current=false;setBusy(false);}
  }

  return <section className="csRefine" aria-label="Review and refine" style={{display:"grid",gap:10,gridTemplateColumns:"minmax(0,1fr)",overflowWrap:"anywhere"}}>
    <strong>Review and refine</strong>
    <small>Each review or message uses one concept round. Keep one image credit available. Feedback is optional. Your original stays in My ads.</small>
    <button type="button" className="btn" disabled={busy || !assets?.media} onClick={()=>run("review")}>Check product, logo and claims</button>
    <div role="log" style={{maxHeight:"32vh",overflowY:"auto",whiteSpace:"pre-wrap"}} ref={history}>
      {turns.map((turn,i)=><div key={i}><strong>{turn.message}</strong><p>{turn.answer}</p></div>)}
    </div>
    <label className="field"><span>Discuss changes</span>
      <textarea rows={2} disabled={busy} value={message} maxLength={1200} onChange={e=>setMessage(e.target.value)} placeholder="What would make this more persuasive?"/>
    </label>
    <button type="button" className="btn" disabled={busy || !message.trim() || !assets?.media} onClick={()=>run("chat")}>Send message</button>
    <label className="field"><span>Changes to apply</span>
      <textarea rows={3} disabled={busy} value={proposal} maxLength={1600} onChange={e=>setProposal(e.target.value)} placeholder="Write your own edit or adapt a suggestion"/>
    </label>
    <button type="button" className="btn main" disabled={busy || !proposal.trim() || !assets?.media} onClick={()=>run("render")}>Generate a copy · {IMAGE_CREDITS} credit</button>
    {busy && <small role="status">Working…</small>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
