"use client";
import {useState} from "react";
import {cast,creatorNames} from "@/lib/studio/intelligence";
import type {AvatarChoice} from "@/lib/studio/avatar";
import type {Voice} from "@/lib/studio/story";
import {blank} from "./Create";
import {BlobImg} from "./BrandPage";
import {go,useStudio} from "./Studio";
import styles from "./AvatarLibrary.module.css";

export function AvatarLibrary(){
  const {items,draft}=useStudio();
  const [description,describe]=useState("");
  const [voice,setVoice]=useState<Voice>("female");
  function choose(avatar:AvatarChoice){
    draft.current={...(draft.current??blank),avatar,format:"ugc"};
    go("ugc");
  }
  const saved=items.filter(i=>i.status==="ready" && i.doc.handsOn && i.doc.presenterPhoto && /^[a-f0-9]{24}$/.test(i.id));
  return <div className={styles.page}>
    <header><h1>Avatars</h1><p>Choose a fictional AI presenter for your next UGC ad. Casting happens when you generate; browsing is free.</p></header>
    <h2>Ready to cast</h2>
    <div className={styles.grid}>{creatorNames.map(name=><button className={styles.card} key={name} type="button" onClick={()=>choose({kind:"preset",name,description:cast[name],voice:name==="Daniel"?"male":"female"})}>
      <img src={"/studio/"+name+".webp"} alt={name+" reference portrait"}/><strong>{name}</strong><span>{cast[name]}</span><span className={styles.action}>Use avatar →</span>
    </button>)}</div>
    <h2>Your previous creators</h2>
    {saved.length?<div className={styles.grid}>{saved.map(i=><button className={styles.card} key={i.id} type="button" onClick={()=>choose({kind:"saved",name:i.name,itemId:i.id,description:"Reuse the fictional adult presenter in this saved project."})}>
      <BlobImg id={i.doc.presenterPhoto!} alt="Previously generated presenter"/><strong>{i.name}</strong><span>Reuse identity and voice</span><span className={styles.action}>Use avatar →</span>
    </button>)}</div>:<p>Finished UGC ads with a checked presenter will appear here.</p>}
    <section className={styles.custom}><h2>Create a custom avatar</h2><p>Describe an original adult presenter. Their appearance is generated with your ad, not before.</p>
    <label>Appearance and personality<textarea value={description} onChange={e=>describe(e.target.value)} maxLength={300} placeholder="An adult creator with curly hair, an oversized linen shirt and a relaxed, expressive delivery"/></label>
    <label>Voice<select value={voice} onChange={e=>setVoice(e.target.value as Voice)}><option value="female">Female</option><option value="male">Male</option></select></label>
    <button type="button" disabled={description.trim().length<20} onClick={()=>choose({kind:"custom",name:"Custom avatar",description:description.trim(),voice})}>Use custom avatar</button></section>
  </div>;
}
