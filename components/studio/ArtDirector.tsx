"use client";

import { StyleReference, planVariations } from "./ModelTools";
import { LogoControl } from "./LogoControl";
import { useRef, useState } from "react";
import { projects } from "./Conversation";
import { SymbolIcon } from "./Symbol";
import { ASSIST_LIMIT } from "@/lib/studio/assist";
import { applyAvatar, avatarDirection } from "@/lib/studio/avatar";
import { concepts } from "@/lib/studio/api";
import { goals, langs, type Pack } from "@/lib/studio/recipes";
import { IMAGE_CREDITS, UGC_CREDITS, PRODUCT_VIDEO_CREDITS } from "@/lib/studio/credits";
import { imageSizes, fonts, newDoc, readableOn } from "@/lib/studio/doc";
import { copyPolicy, productLink, staticSubject, type Direction, type Intent } from "@/lib/studio/direction";
import { newId, getBlob } from "@/lib/studio/store";
import { shrink } from "@/lib/studio/media";
import type { Draft } from "./Create";
import { go, useStudio } from "./Studio";
import styles from "./ArtDirector.module.css";

export type CreativeState = {
  intent: Intent;
  options: Direction[];
  selected: number;
  custom: Direction;
  manual?: boolean;
  modelOnly?: boolean;
  inspiration?: string;
  campaign?: boolean;
  variants?: number;

};
export function ArtDirector({ d, photo, set, busy, pendingLink, setBusy, fail, takePhoto, addLink, importProduct }: {
  takePhoto:(file?:File)=>Promise<void>; addLink:()=>void; importProduct:(url:string)=>Promise<void>;
  d: Draft; photo: string | null; set: (change: Partial<Draft>) => void;
  busy: boolean; pendingLink: boolean; setBusy: (v:boolean) => void; fail: (message:string) => void;
}) {
  const { left, add, brand } = useStudio();
  const lock = useRef(false);
  const state: CreativeState = d.creative ?? {
    intent: { facts:d.detail, audience:"", objective:"", style:d.prompt ?? "", language:"English" },
    custom: { title:"My own direction", scene:"", headline:"", cta:"",
      font:brand.font, color:brand.main, position:"bottom", align:"left", scale:1 },
    selected:-1, options:[]
  };
  const { intent, options, selected, custom } = state;
  const auto = !state.manual && selected < 0;
  const direct=state.modelOnly!==false;
  const chosen = options[selected] ?? custom;
  const update = (change: Partial<CreativeState>) => set({ creative: {...state,...change} });
  const changeIntent = (change: Partial<Intent>) => update({intent:{...intent,...change}, options:[], selected:-1, custom:{...custom,scene:""}});
  const edit = (patch: Partial<Direction>) => selected < 0 ? update({custom:{...custom,...patch}})
    : update({options:options.map((x,i) => i === selected ? {...x,...patch} : x)});
  const format = d.format ?? "image";
  const video = format !== "image";
  const size = direct ? d.size ?? "4:5" : d.size==="1.91:1" ? "4:5" : d.size ?? "4:5";
  const count=direct && !video && (state.variants===2 || state.variants===3) ? state.variants : 1;
  const cost = format==="ugc" ? UGC_CREDITS : video ? PRODUCT_VIDEO_CREDITS : IMAGE_CREDITS*count;
  const ugc=format==="ugc";
  const url = productLink(intent.style);
  const upload = useRef<HTMLInputElement>(null);
  const subject = staticSubject(d.subject, photo, intent.style, intent.facts);
  const assistSource=JSON.stringify([intent,d.subject,d.detail,photo,d.mark,format,size,d.lang]);
  const [keepLogo,setKeepLogo]=useState(false);
  const [assisted,setAssisted]=useState<{source:string;prompt:string}|null>(null);
  const draftPrompt=assisted?.source===assistSource ? assisted : null;
  async function assist() {
    if(busy || lock.current || pendingLink || !intent.style.trim()) return;
    if(url) return fail("Import the product link first, then describe the ad.");
    if(!left?.on || left.confirm || left.credit<IMAGE_CREDITS) return fail("Confirm your account and keep one image credit available for Assist.");
    lock.current=true;
    setBusy(true);
    fail("");
    setAssisted(null);
    try {
      const body=new FormData();
      body.set("task","assist");
      body.set("intent",JSON.stringify({...intent,facts:d.detail,accent:d.mark?.logo && d.mark.blendLogo ? d.mark.logoColor : undefined,language:video?(langs.find(l=>l.id===d.lang)?.label??intent.language):intent.language}));
      body.set("subject",d.subject);
      body.set("format",format);
      body.set("size",video?"9:16":size);
      for(const [key,id] of [["product",photo],["logo",d.mark?.logo]] as const) {
        if(!id) continue;
        const blob=await getBlob(id);
        if(!blob) throw Error("Add the "+key+" again.");
        body.set(key,key==="logo"?blob:await shrink(blob,1024),key);
      }
      const res=await fetch("/api/studio/feedback",{method:"POST",body});
      const result=await res.json();
      if(!res.ok || typeof result.prompt!=="string" || !result.prompt.trim()) throw Error(result.error||"Assist unavailable.");
      setAssisted({source:assistSource,prompt:result.prompt});
    } catch(e) {fail(e instanceof Error?e.message:"Assist unavailable.");}
    finally {lock.current=false;setBusy(false);}
  }
  async function run(plan: boolean) {
    if (busy || lock.current) return;
    if (pendingLink) return fail("Import the product link or cancel it first.");
    if (url) return importProduct(url);
    if (video && (!photo || !d.subject.trim())) return fail("Add a product photo and name, or import a product link.");
    if (!left?.on) return fail("AI generation needs a connected Studio account.");
    if (left.confirm) return fail("Confirm your email before generating.");
    if (left.credit < cost) return fail("You need "+cost+" credit"+(cost===1?"":"s")+" available. Check your plan.");
    if (!subject) return fail("Import a link, add a photo or write a prompt.");
    lock.current = true;
    setBusy(true);
    fail("");
    try {
      const reference = photo ? await getBlob(photo) : null;
      if (photo && !reference) throw new Error("Add the reference photo again.");
      if (format !== "image" && photo) {
        const pack:Pack = {adType:format, subject:d.subject.trim().slice(0,60), detail:d.detail.slice(0,300),
          photo, goal:d.goal ?? "intro", lang:d.lang, clip:false};
        const messages = [[intent.style.trim() || "Show three advertising concepts for "+pack.subject, d.detail].filter(Boolean).join("\n")];
        if(state.inspiration) messages[0]+="\nOptional creative direction: "+state.inspiration;
        if (ugc && d.avatar) messages[0]+="\n"+avatarDirection(d.avatar);
        const planned = await concepts(pack,messages[0],d.reuseStyle,format==="ugc");
        const ideas = ugc && d.avatar ? planned.map(c=>applyAvatar(c,d.avatar!)) : planned;
        if (ideas.length !== 3) throw Error("Couldn’t plan three storyboards. Try another brief.");
        const id = newId();
        await projects({id,pack,messages,concepts:ideas,selected:0,updated:Date.now(),
          mode:d.mode,stage:"concept",prompt:intent.style,facts:d.detail,reuseStyle:d.reuseStyle});
        go("board-"+id);
        return;
      }
      const { clean, noButton } = copyPolicy(intent.style);
      const mark=d.mark;
      const accent=mark?.logo && mark.blendLogo ? mark.logoColor : undefined;
      const briefIntent={...intent,accent};
      if(direct && !plan) {
        const exactLogo=!!mark?.logo && keepLogo;
        const doc=newDoc({layout:"overlay",font:"sans",main:"#ffffff",on:"#111111",
          logo:exactLogo ? mark?.logo??null : null,media:null,name:"",headline:"",detail:"",cta:""});
        doc.fullArtwork=true;
        doc.art={integrated:true,position:"bottom",align:"left",scale:1};
        const variants=count>1 ? await planVariations(subject,briefIntent,state.inspiration,reference??null,size,count,state.campaign) : [state.inspiration];
        const series=count>1 ? newId() : undefined;
        for(const [index,inspiration] of variants.entries()) {
          await add({name:subject+(series?" · "+(index+1):""),kind:"image",size,status:"working",doc,series,
          ask:{photo,logo:exactLogo?undefined:mark?.logo,brief:{kind:"image",subject,goal:d.goal??"intro",scene:"studio",motion:"reveal",
            business:"",color:"#ffffff",hasPhoto:!!photo,complete:{intent:{...briefIntent,facts:d.detail},inspiration,variation:count>1?(state.campaign?"campaign":"independent"):undefined,size,exactLogo,logo:!exactLogo && !!mark?.logo}}}});
        }
        go("library");
        return;
      }
      let concept = chosen;
      if (plan || (auto && !clean)) {
        const body = new FormData();
        body.set("subject",subject);
        body.set("size",size);
        if (!plan) body.set("mode","auto");
        body.set("intent",JSON.stringify(briefIntent));
        if (reference) body.set("photo",await shrink(reference,1024),"photo.jpg");
        const res = await fetch("/api/studio/directions",{method:"POST",body});
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Couldn’t plan your concepts.");
        if (plan) {
          update({options:result.ideas, selected:0});
          return;
        }
        concept = result.ideas?.[0];
        if (!concept?.scene) throw new Error("No design returned. Try again or use manual copy and layout.");
      }
      const direction = {...concept, ...(clean ? {headline:"",support:"",cta:""} : noButton ? {cta:""} : {}),
        scene:concept.scene.trim() || intent.style.trim() ||
        "Design an original campaign visual tailored to the brief and the product."};
      const {color, font, headline, cta, position, align, scale} = direction;
      const doc = newDoc({layout:"overlay",font,main:color,on:readableOn(color),
        logo:mark?.logo??null, name:"",
        media:null, headline, detail:"", cta});
      const detail = doc.texts.find(t=>t.id==="detail");
      if (detail) detail.text = direction.support ?? "";
      doc.logoColor=mark?.logoColor;
      doc.blendLogo=mark?.blendLogo;
      doc.art = {position,align,scale,integrated:true,autoReview:auto && (!clean || !!mark?.logo)};
      await add({name:subject+" · "+direction.title,kind:"image",size,status:"working",doc,
        ask:{photo,brief:{kind:"image",subject,goal:d.goal ?? "intro",scene:"studio",motion:"reveal",
          color,business:"",hasPhoto:!!photo,art:{intent:briefIntent,direction,size:size==="1.91:1"?"4:5":size}}}});
      go("library");
    } catch (e) { fail(e instanceof Error ? e.message : "Please try again."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <fieldset className="csFields" disabled={busy} aria-busy={busy}>
    <div className="studioKinds" role="group" aria-label="Choose ad type">
      {([["image","Static ad","image"],["video","Product video","video"],["ugc","UGC ad","video"]] as const).map(([id,label,icon])=>
        <button key={id} type="button" aria-pressed={format===id} onClick={()=>set({format:id})}><SymbolIcon name={icon}/>{label}</button>)}
    </div>
    <div className="csBox">
      <textarea id="csPrompt" aria-label="Creative prompt or product link" maxLength={1500} placeholder="Describe your ad or paste a product link…"
        value={intent.style} onChange={e=>set({prompt:e.target.value})}
        onPaste={e=>{const image=e.clipboardData.files[0];if(image?.type.startsWith("image/")){e.preventDefault();void takePhoto(image);}}}/>
      
      <div className="csTools">
        <input ref={upload} hidden type="file" accept="image/*" aria-label="Reference image" onChange={e=>{void takePhoto(e.target.files?.[0]);e.target.value="";}}/>
        <button onClick={()=>upload.current?.click()}><SymbolIcon name="add"/>{photo?"Replace":"Add image"}</button>
        <button onClick={addLink} aria-expanded={pendingLink}><SymbolIcon name="link"/>Add link</button>
        <button type="button" title="Improve your prompt · 1 concept round" disabled={pendingLink || !intent.style.trim() || !!url} onClick={assist}><SymbolIcon name="bulb"/>Assist</button>
        {video ? <span>{ugc?"30 sec · ":""}9:16 · {cost} credits</span> : <label className="studioRatio"><select aria-label="Aspect ratio" value={size} onChange={e=>set({size:e.target.value as Draft["size"]})}>
            {imageSizes.filter(x=>direct || x.id!=="1.91:1").map(x=><option key={x.id} value={x.id}>{x.id} · {x.label}</option>)}
          </select>
        </label>}
        <button className="csGo" disabled={pendingLink || !!draftPrompt} onClick={()=>run(false)}>
          {busy?"Working…":url?"Import product":video?"Review storyboard":<>Generate{count>1?" "+count:""} <span><SymbolIcon name="coins"/>{cost}<span className="unseen"> {cost===1?"credit":"credits"}</span></span></>}
        </button>
      </div>
    </div>
    {draftPrompt && <section className={styles.assist} aria-label="Review assisted prompt">
      <label htmlFor="assistedPrompt"><strong>Review your prompt</strong></label>
      <textarea id="assistedPrompt" rows={6} maxLength={ASSIST_LIMIT} value={draftPrompt.prompt} onChange={e=>setAssisted({...draftPrompt,prompt:e.target.value})}/>
      <small>Edit this draft, then use it in Studio. Nothing is generated automatically.</small>
      <div><button type="button" className="btn main" disabled={!draftPrompt.prompt.trim()} onClick={()=>{set({prompt:draftPrompt.prompt.trim()});setAssisted(null);}}>Use prompt</button>{" "}<button type="button" className="btn" onClick={()=>setAssisted(null)}>Cancel</button></div>
    </section>}
    <details className="csRefine">
      <summary>{video?"Video settings":"Logo & creative options"}{!video && d.mark?.logo?" · Logo added":""}{!video && !direct?" · Editable text":""}{state.inspiration?" · Reference applied":""}</summary>
    {!video && <LogoControl value={d.mark??{logo:null}} onBusy={setBusy} onChange={mark=>set({mark})}/>}
    {!video && direct && d.mark?.logo && <label style={{display:"flex",alignItems:"center",gap:8,minHeight:44}}>
      <input type="checkbox" style={{width:20,height:20,minHeight:0}} checked={keepLogo} onChange={e=>setKeepLogo(e.target.checked)}/>
      Keep original logo as a movable layer
    </label>}
    {ugc && <p style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}><a href="#avatars">{d.avatar ? "Change avatar: "+d.avatar.name : "Choose an avatar (optional)"}</a>{d.avatar && <button type="button" className="link" onClick={()=>set({avatar:undefined})}>Use Auto instead</button>}</p>}
    {ugc && <div className="ugcModes" role="group" aria-label="Creative direction">
      <button aria-pressed={d.mode!=="custom"} onClick={()=>set({mode:"auto"})}>Auto</button>
      <button aria-pressed={d.mode==="custom"} onClick={()=>set({mode:"custom"})}>Custom</button>
    </div>}

      {!video && <label className="csVariants">Text and logo
        <select value={direct?"built":"layers"} onChange={e=>update({modelOnly:e.target.value==="built"})}>
          <option value="built">Design together with AI</option>
          <option value="layers">Keep as editable layers</option>
        </select>
      </label>}
    {!video && direct && <label className="csVariants">Ads per brief
      <select value={count} onChange={e=>update({variants:Number(e.target.value)})}>
        <option value={1}>1 ad · 1 credit</option>
        <option value={2}>2 ads · 2 credits + 1 concept round</option>
        <option value={3}>3 ads · 3 credits + 1 concept round</option>
      </select>
    </label>}
    {!video && direct && count>1 && <label className="csVariants">Creative direction
      <select value={state.campaign?"campaign":"independent"} onChange={e=>update({campaign:e.target.value==="campaign"})}>
        <option value="independent">Independent ideas</option>
        <option value="campaign">One campaign, different ads</option>
      </select>
    </label>}
    {(video || direct) && <StyleReference brief={[format,subject,intent.style,intent.facts].join(" · ")} value={state.inspiration??""} change={inspiration=>update({inspiration})} busy={setBusy} fail={fail}/>}
      {!video && direct && <div className={styles.panel}>
    <div className={styles.row}>
      <label>Audience<input maxLength={200} value={intent.audience} placeholder="Who should see this?" onChange={e=>changeIntent({audience:e.target.value})}/></label>
      <label>Campaign objective<input maxLength={200} value={intent.objective} placeholder="Drive first orders" onChange={e=>changeIntent({objective:e.target.value})}/></label>
      <label>Copy language<input maxLength={50} value={intent.language} onChange={e=>changeIntent({language:e.target.value})}/></label>
    </div>
      </div>}
    </details>
    {!video && !direct && !url && <button className="csSuggest" disabled={pendingLink} onClick={()=>run(true)}><SymbolIcon name="bulb"/>{options.length?"Suggest 3 more ideas":"Suggest 3 ideas"}</button>}
    {(video || d.source || d.subject || photo) && <details className="studioProduct" open={video||undefined}><summary>Product details{d.subject?" · "+d.subject:""}</summary><div className={styles.panel}>
      {ugc && <div className="ugcPrefs">
        <small>{d.mode==="custom"?"Choose your creator and direct each shot after planning.":"We’ll recommend a creator and shots. You can change anything before filming."}</small>
        <label><input type="checkbox" checked={!!d.reuseStyle} onChange={e=>set({reuseStyle:e.target.checked})}/> Reuse the style of a previous ad for this product</label>
      </div>}
      {video && <small>Planning uses 0 credits. {ugc?"A 30-second ad costs "+cost+" credits.":"Product videos start at "+cost+" credits for 15 seconds."} Review the storyboard and cost before rendering.</small>}
      {(video || d.source || d.subject || photo) && <div className={styles.row}>
        <label>Product name<input value={d.subject} placeholder={video?"Required for video":"Optional"} maxLength={video?60:80} onChange={e=>set({subject:e.target.value})}/></label>
        <label>Product facts or offer<input value={d.detail} placeholder="Optional" maxLength={300} onChange={e=>set({detail:e.target.value})}/></label>
        {video && <>
          <label>Goal<select value={d.goal ?? "intro"} onChange={e=>set({goal:e.target.value as Draft["goal"]})}>{goals.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}</select></label>
          <label>Language<select value={d.lang} onChange={e=>set({lang:e.target.value as Draft["lang"]})}>{langs.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
        </>}
      </div>}
    </div></details>}
    {!video && !direct && <div className={styles.panel}>
      <>
    {options.length > 0 && <div className={styles.cards} role="group" aria-label="Choose a concept">
      {options.map((x,i)=><button type="button" key={i} aria-pressed={selected===i} onClick={()=>update({selected:i})}>
        <span style={{background:x.color}}/>{x.title}
        {x.treatment && <small>{[x.treatment,x.camera,x.presentation].filter(Boolean).join(" · ")}</small>}
        <strong>{x.headline}</strong><small>{x.scene}</small>
      </button>)}
      <button type="button" aria-pressed={selected===-1 && !auto} onClick={()=>update({selected:-1,manual:true})}>Use my own direction</button>
    </div>}
    {options.length > 0 && !auto && <label>{chosen.title}<textarea rows={3} maxLength={1800} value={chosen.scene} placeholder="Optional visual instructions, e.g. studio macro on a wet glass shelf with a pear in soft focus" onChange={e=>edit({scene:e.target.value,treatment:undefined,camera:undefined,presentation:undefined})}/></label>}
    {auto && !copyPolicy(intent.style).clean && <small>Generate uses one concept round to design the image and write editable copy.</small>}
    {!photo && <small>For accurate packaging, add a product photo. Check any generated label before publishing.</small>}
    <details><summary>Copy and creative settings</summary>
    <div className={styles.row}>
      <label>Audience<input maxLength={200} value={intent.audience} placeholder="Who should see this?" onChange={e=>changeIntent({audience:e.target.value})}/></label>
      <label>Campaign objective<input maxLength={200} value={intent.objective} placeholder="Drive first orders" onChange={e=>changeIntent({objective:e.target.value})}/></label>
      <label>Copy language<input maxLength={50} value={intent.language} onChange={e=>changeIntent({language:e.target.value})}/></label>
    </div>
    {selected < 0 && <label><input type="checkbox" checked={!auto} onChange={e=>update({manual:e.target.checked})}/> Set copy and layout manually</label>}
    {!auto && <>
    <div className={styles.row}>
      <label>Headline<input maxLength={100} value={chosen.headline} placeholder="Leave empty to omit" onChange={e=>edit({headline:e.target.value})}/></label>
      <label>Supporting line<input maxLength={60} value={chosen.support ?? ""} onChange={e=>edit({support:e.target.value})}/></label>
      <label>Button text<input maxLength={35} value={chosen.cta} placeholder="Leave empty to omit" onChange={e=>edit({cta:e.target.value})}/></label>
    </div>

      <div className={styles.row}>
        <label>Typeface<select value={chosen.font} onChange={e=>edit({font:e.target.value as Direction["font"]})}>{fonts.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        <label>Copy position<select value={chosen.position} onChange={e=>edit({position:e.target.value as Direction["position"]})}><option value="top">Top</option><option value="bottom">Bottom</option></select></label>
        <label>Alignment<select value={chosen.align} onChange={e=>edit({align:e.target.value as Direction["align"]})}><option>left</option><option>center</option><option>right</option></select></label>
        <label>Shade<input type="color" value={chosen.color} onChange={e=>edit({color:e.target.value})}/></label>
        <label>Headline size<input type="range" min=".65" max="1.3" step=".01" value={chosen.scale} onChange={e=>edit({scale:Number(e.target.value)})}/></label>
      </div>
    </>}
    </details>
      </>
    </div>}
  </fieldset>;
}

