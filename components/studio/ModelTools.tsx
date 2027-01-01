"use client";

import { useRef, useState } from "react";
import { type Doc, type Size, heightOf, newDoc } from "@/lib/studio/doc";
import { draw, type Assets } from "@/lib/studio/draw";
import { adaptation, linkedSizes } from "@/lib/studio/adaptation";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import { shrink, exportImage } from "@/lib/studio/media";
import { getBlob, saveBlob, type Item } from "@/lib/studio/store";
import { go, useStudio } from "./Studio";
import { LogoControl, type LogoChoice } from "./LogoControl";

export async function planVariations(subject:string,intent:unknown,direction:string|undefined,photo:Blob|null,size:Size,count:number,campaign=false):Promise<string[]> {
  const body=new FormData();
  body.set("task","variations");
  body.set("count",String(count));
  if(campaign) body.set("series","campaign");
  body.set("brief",JSON.stringify({subject,intent,direction,size}));
  if(photo) body.set("photo",await shrink(photo,768),"product.jpg");
  const response=await fetch("/api/studio/feedback",{method:"POST",body});
  const data=await response.json();
  if(!response.ok || data.directions?.length!==count) throw Error(data.error || "Couldn’t prepare the set.");
  return data.directions;
}

type Turn = {message:string; answer:string; proposal:string};

async function feedback(body:FormData):Promise<Pick<Turn,"answer"|"proposal">> {
  const response=await fetch("/api/studio/feedback",{method:"POST",body});
  const data=await response.json();
  if(!response.ok) throw Error(data.error || "Feedback unavailable.");
  return data;
}

export function StyleReference({value,change,busy,fail,brief}:{
  brief:string; value:string; change:(value:string)=>void; busy:(on:boolean)=>void; fail:(message:string)=>void
}) {

  const lock=useRef(false);
  const {items}=useStudio();
  const [anchor,setAnchor]=useState("");
  const options=items.filter(i=>i.kind==="image" && i.status==="ready" && i.doc.media);
  const picker=useRef<HTMLInputElement>(null);
  const [reference,setReference]=useState<File|null>(null);

  async function analyze() {
    if(lock.current) return;
    lock.current=true;
    busy(true);
    fail("");
    try {
      const chosen=options.find(i=>i.id===anchor);
      const inspiration=chosen ? await exportImage(chosen.doc,chosen.ask?.brief.complete?.size??chosen.size) : reference;
      if(!inspiration) throw Error("Choose a reference first.");
      const body=new FormData();
      if(chosen) body.set("series","campaign");
      body.set("message",brief);
      body.set("task","inspiration");
      body.set("inspiration",await shrink(inspiration,1024),"inspiration.jpg");
      change((await feedback(body)).answer.slice(0,1000));
    } catch(e) {fail(e instanceof Error ? e.message : "Reference unavailable.");}
    finally {busy(false);lock.current=false;}
  }

  return <div>
    <input hidden ref={picker} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Reference ad for inspiration"
      onChange={e=>{const file=e.target.files?.[0]; if(file) {setReference(file);setAnchor("");change("");} e.target.value="";}}/>
    <button type="button" className="btn" onClick={()=>picker.current?.click()}>
      {reference ? "Replace reference ad" : "Add reference ad"}
    </button>
    {reference && <p style={{overflowWrap:"anywhere"}}>{reference.name} <button type="button" className="link" onClick={()=>{setReference(null);change("");}}>Remove file</button></p>}
    {!!options.length && <label className="field"><span>Continue a campaign</span>
      <select value={anchor} onChange={e=>{setAnchor(e.target.value);setReference(null);change("");}}>
        <option value="">Choose from My ads</option>
        {options.map(i=><option key={i.id} value={i.id}>{i.name} · {new Date(i.created).toLocaleString()}</option>)}
      </select>
    </label>}
    {(reference || anchor) && <button type="button" className="btn" onClick={analyze}>Analyze {anchor?"campaign":"reference"} · 1 concept round</button>}
    {value && <div><label className="field"><span>Direction for this brief</span>
      <textarea value={value} rows={4} maxLength={1000} onChange={e=>change(e.target.value)}/>
    </label><button type="button" className="link" onClick={()=>change("")}>Remove inspiration</button></div>}
  </div>;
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
  const {add,left,items}=useStudio();
  const saved=linkedSizes(items,item).get(size);
  const discussion=useRef<HTMLDetailsElement>(null);
  const history=useRef<HTMLDivElement>(null);
  const [turns,setTurns]=useState<Turn[]>([]);
  const [message,setMessage]=useState("");
  const [proposal,setProposal]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  const ask=item.ask;
  const complete=ask?.brief.complete;
  const currentLogo=doc.logo||ask?.logo||null;
  const [mark,setMark]=useState<LogoChoice|null>(null);
  const originalMark:LogoChoice={logo:currentLogo,blendLogo:!!complete?.intent.accent,logoColor:complete?.intent.accent};
  const chosenMark=mark??originalMark;
  const logoChanged=!!mark && (mark.logo!==originalMark.logo || !!mark.blendLogo!==!!originalMark.blendLogo || (mark.blendLogo && mark.logoColor!==originalMark.logoColor));

  async function run(task:"review"|"chat"|"render"|"resize") {
    if(!ask || !complete || !assets?.media || lock.current) return;
    lock.current=true;
    setBusy(true);
    setError("");
    try {
      if(!left?.on || left.confirm || left.credit<IMAGE_CREDITS) throw Error("Confirm your account and keep one image credit available.");
      // Keep the source mark out of model input, including the flattened edit snapshot.
      const base=complete.exactLogo ? {...doc,logo:null} : doc;
      if(task==="resize") {
        if(saved) return;
        if(doc.logo&&!assets.logo) throw Error("Wait for the logo to load.");
        const from=await saveBlob(await snapshot(base,complete.size,assets));
        await add(adaptation({...item,doc},size,from));
        go("library");
        return;
      }
      const artwork=await snapshot(task==="render" ? base : doc,task==="render" ? complete.size : size,assets);
      const logo=doc.logo || ask.logo;
      if(task==="render") {
        if(!proposal.trim() && !logoChanged) return;
        const nextLogo=chosenMark.logo;
        if(nextLogo && !await getBlob(nextLogo)) throw Error("Add the logo again.");
        const exactLogo=!!complete.exactLogo && !!nextLogo;
        const logoEdit=complete.exactLogo && logoChanged ? "The separate logo layer is handled by the editor. Preserve the rest of the artwork." : logoChanged ? (nextLogo ?
          "Integrate the supplied logo into the finished ad. Replace the existing separate brand mark if present; keep the product packaging and all other elements unchanged." :
          "Remove the separate brand mark from the creative, leaving product packaging and other elements unchanged.") : "";
        const edit=[logoEdit,proposal.trim()].filter(Boolean).join("\n");
        if(edit.length>1600) throw Error("Shorten the edit so the full request fits with the logo change.");
        const accent=nextLogo && chosenMark.blendLogo ? chosenMark.logoColor : undefined;
        const from=await saveBlob(artwork);
        const blank=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",
          logo:null,media:null,name:"",headline:"",detail:"",cta:""});
        if(exactLogo) blank.logo=nextLogo??null;
        blank.fullArtwork=true;
        blank.art={integrated:true,position:"bottom",align:"left",scale:1};
        await add({kind:"image",size,status:"working",from,doc:blank,parentId:item.id,series:item.series??item.id,
          name:ask.brief.subject+" · Revision",
          ask:{...ask,logo:exactLogo?undefined:nextLogo??undefined,brief:{...ask.brief,complete:{size,intent:{...complete.intent,accent},exactLogo,logo:!exactLogo && !!nextLogo,edit}}}});
        go("library");
        return;
      }
      const body=new FormData();
      body.set("task",task);
      body.set("artwork",artwork,"finished.jpg");
      body.set("intent",JSON.stringify(complete.intent));
      body.set("subject",ask.brief.subject);
      body.set("placement",size);
      body.set("lastEdit",complete.edit??"");
      if(task==="review" && item.from && complete.edit){
        const prior=await getBlob(item.from);
        if(prior) body.set("previous",await shrink(prior,640),"before.jpg");
      }
      for(const [key,id] of [["product",ask.photo],["logo",logo]] as const) {
        if(!id) continue;
        const file=await getBlob(id);
        if(file) body.set(key,key==="logo" ? file : await shrink(file,1024),key);
      }
      if(discussion.current) discussion.current.open=true;
      const question=task==="review" ? "Check product, logo and claims" : message.trim();
      body.set("message",question);
      body.set("conversation",JSON.stringify({history:turns.slice(-4),draft:proposal}));
      const result=await feedback(body);
      setTurns(previous=>[...previous,{message:question,...result}]);
      requestAnimationFrame(()=>{ if(history.current) history.current.scrollTop=history.current.scrollHeight; });
      if(task==="chat") setMessage("");
      if(result.proposal && (task==="chat" || !proposal.trim())) setProposal(result.proposal);
    } catch(e) {setError(e instanceof Error ? e.message : "Couldn’t process your request.");}
    finally {lock.current=false;setBusy(false);}
  }

  return <section className="csRefine" aria-label="Review and refine" style={{display:"grid",gap:10,gridTemplateColumns:"minmax(0,1fr)",overflowWrap:"anywhere"}}>
    {size!==complete?.size && !doc.crop[size] && doc.layout==="overlay" && <div>
      {saved ? saved.status==="ready" ? <a className="btn" href={"#edit-"+saved.id}>Open saved {size} ad</a> : <p role="status">AI resize in progress in My ads</p> :
        <button className="btn main" type="button" disabled={busy||!assets?.media} onClick={()=>run("resize")}>AI resize to {size} · {IMAGE_CREDITS} credit</button>}
      <p>The preview fits your original. AI resize creates a full-frame copy for this placement.</p>
    </div>}
    <button type="button" className="btn" disabled={busy || !assets?.media} onClick={()=>run("review")}>Check final ad · 1 concept round</button>
    <strong>Edit with AI</strong>
    <label className="field"><span>What should change?</span>
      <textarea rows={3} disabled={busy} value={proposal} maxLength={1600} onChange={e=>setProposal(e.target.value)} placeholder="Describe your changes…"/>
    </label>
    <details>
      <summary>Change logo</summary>
      <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}><LogoControl value={chosenMark} onChange={setMark} onBusy={setBusy} editor/></fieldset>
      <small>Apply the logo changes with Generate a copy. The original is unchanged.</small>
    </details>
    <button type="button" className="btn main" disabled={busy || (!proposal.trim() && !logoChanged) || !assets?.media} onClick={()=>run("render")}>Generate a copy · {IMAGE_CREDITS} credit</button>
    <small>Your original stays in My ads.</small>
    <details ref={discussion}>
      <summary>Review or discuss this ad</summary>
      <small>Each message or review uses one concept round. Keep one image credit available.</small>

    <div role="log" style={{maxHeight:"32vh",overflowY:"auto",whiteSpace:"pre-wrap"}} ref={history}>
      {turns.map((turn,i)=><div key={i}><strong>{turn.message}</strong><p>{turn.answer}</p>{turn.proposal && turn.proposal!==proposal && <button type="button" className="btn" disabled={busy} onClick={()=>setProposal(turn.proposal)}>Use suggested edit</button>}</div>)}
    </div>
    <label className="field"><span>Discuss changes</span>
      <textarea rows={2} disabled={busy} value={message} maxLength={1200} onChange={e=>setMessage(e.target.value)} placeholder="What would make this more persuasive?"/>
    </label>
    <button type="button" className="btn" disabled={busy || !message.trim() || !assets?.media} onClick={()=>run("chat")}>Send message</button>
    </details>
    {busy && <small role="status">Working…</small>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

