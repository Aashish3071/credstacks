"use client";

import { useEffect, useRef, useState } from "react";
import { type Doc, type Size, heightOf } from "@/lib/studio/doc";
import { draw, type Assets } from "@/lib/studio/draw";
import { claimRisks } from "@/lib/studio/direction";
import { IMAGE_CREDITS } from "@/lib/studio/credits";
import { getBlob, type Item } from "@/lib/studio/store";
import { shrink } from "@/lib/studio/media";
import { revisedDoc, type Revision } from "@/lib/studio/refinement";
import { reviewDesign } from "@/lib/studio/review";
import { go, useStudio } from "./Studio";

type Suggestion={source:Doc; size:Size; revision:Revision; next:Doc; request:string};

export function Refine({item,doc,size,assets}:{item:Item;doc:Doc;size:Size;assets:Assets|null}) {
  const {add,left}=useStudio();
  const [request,setRequest]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [proposal,setProposal]=useState<Suggestion|null>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const lock=useRef(false);
  const suggestion=proposal?.source===doc && proposal.size===size && proposal.request===request ? proposal : null;
  useEffect(()=>{
    if (!canvas.current || !assets || !suggestion || suggestion.revision.visual) return;
    const ctx=canvas.current.getContext("2d");
    if(ctx) draw(ctx,480,suggestion.next,size,assets);
  },[assets,size,suggestion]);
  const ask=item.ask;
  const art=ask?.brief.art;
  if (!ask || !art || !doc.media || doc.media.kind!=="image") return null;
  const photoId=doc.media.blob;
  const currentAsk=ask;
  const original=art;
  const intent={...original.intent,accent:doc.logo && doc.blendLogo ? doc.logoColor : undefined};
  const text=(role:string)=>doc.texts.find(t=>t.role===role)?.text??"";

  const risks=claimRisks(doc.texts.map(t=>t.text).join(". "),ask.brief.subject+" "+intent.facts);
  const review="Review this finished ad for purchase appeal, product accuracy and how well the logo and typography fit the scene. Suggest the smallest useful improvement.";
  async function run(save:boolean, instruction=request) {
    if(size==="1.91:1" || lock.current || !assets?.media || !instruction.trim()) return;
    lock.current=true;
    setBusy(true);
    setError("");
    try {
      if(!left?.on || left.confirm || left.credit<IMAGE_CREDITS) throw Error("Confirm your account and keep one image credit available for planning.");
      if(!save) {
        const file=await getBlob(photoId);
        if(!file) throw Error("The current image is unavailable.");
        const body=new FormData();
        body.set("subject",currentAsk.brief.subject);
        body.set("intent",JSON.stringify(intent));
        body.set("change",instruction);
        body.set("current",JSON.stringify({...original.direction,font:doc.font,color:doc.main,
          position:doc.art?.position,align:doc.art?.align,scale:doc.art?.scale,
          headline:text("headline"),support:text("detail"),cta:text("cta")}));
        body.set("photo",await shrink(file,1024),"creative.jpg");
        const render=document.createElement("canvas");
        render.width=768;
        render.height=Math.round(heightOf(size)*7.68);
        const ctx=render.getContext("2d");
        if(!ctx) throw Error("Couldn’t capture the ad for review.");
        draw(ctx,render.width,doc,size,assets);
        const full=await new Promise<Blob|null>(resolve=>render.toBlob(resolve,"image/jpeg",.9));
        if(!full) throw Error("Couldn’t capture the ad for review.");
        body.set("render",full,"finished.jpg");
        if(currentAsk.photo && currentAsk.photo!==photoId) {
          const ref=await getBlob(currentAsk.photo);
          if(ref) body.set("reference",await shrink(ref,768),"reference.jpg");
        }
        const response=await fetch("/api/studio/refine",{method:"POST",body});
        const data=await response.json();
        if(!response.ok) throw Error(data.error||"Couldn’t refine this ad.");
        const revision:Revision=data;
        const draft=revisedDoc(doc,revision);
        const next=revision.visual || revision.copyOnly ? draft : reviewDesign(draft,size,assets,instruction);
        setProposal({source:doc,revision,next,request:instruction,size});
        return;
      }
      if(!suggestion) throw Error("The design changed. Review the changes again.");
      const {revision,next}=suggestion;
      const {direction,visual}=revision;
      const photo=currentAsk.photo ?? photoId;
      if(visual && !(await getBlob(photo))) throw Error("Your reference photo is missing. Original kept.");
      const copy=await add({kind:"image",status:visual?"working":"ready",size,doc:next,
        name:currentAsk.brief.subject+" · "+direction.title,
        ask:{photo,brief:{...currentAsk.brief,hasPhoto:true,color:direction.color,
          art:{size,direction,intent:{...intent,style:request}}}}});
      go(visual?"library":"edit-"+copy.id);
    } catch(e) { setError(e instanceof Error?e.message:"Couldn’t save the revision."); }
    finally {lock.current=false;setBusy(false);}
  }

  return <details className="csRefine">
    <summary>Refine with AI</summary>
    {!!risks.length && <p role="alert">Check these claims against product facts before export — {risks.join(", ")}</p>}
    {!suggestion && <button type="button" className="btn" disabled={busy || !assets?.media}
      onClick={()=>{setRequest(review);void run(false,review);}}>Review finished ad · 1 concept round</button>}
    <label className="field"><span>What should change?</span>
      <textarea disabled={busy} rows={3} maxLength={700} value={request} placeholder="Shorten the hook or try a burgundy backdrop…" onChange={e=>{setRequest(e.target.value);setProposal(null);setError("");}}/>
    </label>
    <small>Each suggestion sends the finished ad and available product reference for review and uses one concept round. Your original stays in My ads.</small>
    {suggestion ? <>
      {suggestion.revision.review && <p role="status">{suggestion.revision.review}</p>}
      <strong>{suggestion.revision.direction.title}</strong>
      {suggestion.revision.visual ? <>
        <p>{suggestion.revision.direction.scene}</p>
        <p>{[suggestion.revision.direction.headline,suggestion.revision.direction.support,suggestion.revision.direction.cta].filter(Boolean).join(" · ")}</p>
        <small>New photo using your product reference. The image will render after confirmation.</small>
      </> : <canvas aria-label="Proposed design" ref={canvas} width={480} height={Math.round(heightOf(size)*4.8)}/>}
      <button type="button" className="btn main" disabled={busy} onClick={()=>run(true)}>
        {busy?"Saving…":suggestion.revision.visual?"Generate copy · "+IMAGE_CREDITS+" credit":"Save a copy · 0 image credits"}
      </button>
      <button type="button" className="link" disabled={busy} onClick={()=>setProposal(null)}>Discard suggestion</button>
    </> : <button type="button" className="btn" disabled={!request.trim() || !assets?.media || busy} onClick={()=>run(false)}>{busy?"Planning…":"Preview changes"}</button>}
    {error && <p role="alert">{error}</p>}
  </details>;
}
