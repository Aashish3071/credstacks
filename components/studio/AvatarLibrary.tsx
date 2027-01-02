"use client";
import {useState,type ReactNode} from "react";
import {cast,creatorNames} from "@/lib/studio/intelligence";
import type {AvatarChoice} from "@/lib/studio/avatar";
import type {Voice} from "@/lib/studio/story";
import {newId,type Brand,type BrandEntry,type Item} from "@/lib/studio/store";
import {blank} from "./Create";
import {BlobImg} from "./BrandPage";
import {go,useStudio} from "./Studio";
import styles from "./AvatarLibrary.module.css";

// Everyone who can present an ad: ready faces, people from earlier ads, and saved descriptions.
export function useAvatars():{key:string;choice:AvatarChoice;note:string;picture?:ReactNode}[]{
  const {items,brand}=useStudio();
  return [
    ...creatorNames.map(name=>({key:"preset:"+name,note:cast[name],picture:<img src={"/studio/"+name+".webp"} alt=""/>,
      choice:{kind:"preset",name,description:cast[name],voice:name==="Daniel"?"male":"female"} as AvatarChoice})),
    ...presenters(items).map(i=>({key:i.id,note:"Same face and voice",picture:<BlobImg id={i.doc.presenterPhoto!} alt=""/>,
      choice:{kind:"saved",name:i.name,itemId:i.id,description:"Reuse the fictional adult presenter in this saved project."} as AvatarChoice})),
    ...briefs(brand).map(p=>({key:"custom:"+p.name,note:p.detail,
      choice:{kind:"custom",name:p.name,description:p.detail,voice:p.voice??"female"} as AvatarChoice})),
  ];
}
const presenters=(items:Item[])=>items.filter(i=>i.status==="ready" && !!i.pack && !i.parentId && i.doc.handsOn && i.doc.presenterPhoto && /^[a-f0-9]{24}$/.test(i.id));
const briefs=(brand:Brand)=>(brand.entries??[]).filter(e=>e.kind==="Avatars"&&!e.photo);

export function AvatarLibrary(){
  const {items,draft,brand,setBrand}=useStudio();
  const [name,setName]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [description,describe]=useState("");
  const [voice,setVoice]=useState<Voice>("female");
  function choose(avatar:AvatarChoice){
    draft.current={...(draft.current??blank),avatar,format:"ugc"};
    go("ugc");
  }
  const profiles=briefs(brand);
  function editProfile(p:BrandEntry){setEditing(p.id);setName(p.name);describe(p.detail);setVoice(p.voice??"female");document.getElementById("avatar-profile-name")?.focus();}
  function saveProfile(){
    if(name.trim().length<2||description.trim().length<20)return;
    const profile:BrandEntry={id:editing??newId(),kind:"Avatars",name:name.trim(),detail:description.trim(),voice};
    setBrand({...brand,entries:[...(brand.entries??[]).filter(e=>e.id!==profile.id),profile]});
    choose({kind:"custom",name:profile.name,description:profile.detail,voice});
  }
  const saved=presenters(items);
  return <div className={styles.page}>
    <h2>Ready to use</h2><p>AI people who present your UGC ads. Looking is free.</p>
    <div className={styles.grid}>{creatorNames.map(name=><button className={styles.card} key={name} type="button" onClick={()=>choose({kind:"preset",name,description:cast[name],voice:name==="Daniel"?"male":"female"})}>
      <img src={"/studio/"+name+".webp"} alt={name+" reference portrait"}/><strong>{name}</strong><span>{cast[name]}</span><span className={styles.action}>Use in an ad →</span>
    </button>)}</div>
    <h2>From your earlier ads</h2>
    {saved.length?<div className={styles.grid}>{saved.map(i=><button className={styles.card} key={i.id} type="button" onClick={()=>choose({kind:"saved",name:i.name,itemId:i.id,description:"Reuse the fictional adult presenter in this saved project."})}>
      <BlobImg id={i.doc.presenterPhoto!} alt="Previously generated presenter"/><strong>{i.name}</strong><span>Reuse identity and voice</span><span className={styles.action}>Use in an ad →</span>
    </button>)}</div>:<p>Presenters from your finished UGC ads appear here, with the same face and voice.</p>}
    <h2>Your descriptions</h2>
    {profiles.length?<div className={styles.grid}>{profiles.map(p=><div key={p.id} className={styles.card}><strong>{p.name}</strong><span>{p.detail}</span><span>{p.voice??"female"} voice</span><button type="button" onClick={()=>choose({kind:"custom",name:p.name,description:p.detail,voice:p.voice??"female"})}>Use in an ad</button><button type="button" onClick={()=>editProfile(p)}>Edit</button><button type="button" onClick={()=>{setBrand({...brand,entries:(brand.entries??[]).filter(e=>e.id!==p.id)});if(editing===p.id){setEditing(null);setName("");describe("");}}}>Delete</button></div>)}</div>:<p>Describe a presenter below to save it here. To keep the exact same face, use someone from your earlier ads.</p>}
    <section className={styles.custom}><h2>{editing?"Edit description":"Describe your own"}</h2><p>Describe an original adult presenter. Their appearance is generated with your ad, not before.</p>
    <label>Avatar name<input id="avatar-profile-name" value={name} onChange={e=>setName(e.target.value)} maxLength={60} placeholder="e.g. Alex"/></label>
    <label>Appearance and personality<textarea value={description} onChange={e=>describe(e.target.value)} maxLength={300} placeholder="An adult creator with curly hair, an oversized linen shirt and a relaxed, expressive delivery"/></label>
    <label>Voice<select value={voice} onChange={e=>setVoice(e.target.value as Voice)}><option value="female">Female</option><option value="male">Male</option></select></label>
    <button type="button" disabled={name.trim().length<2||description.trim().length<20} onClick={saveProfile}>Save and use</button> {editing&&<button type="button" onClick={()=>{setEditing(null);setName("");describe("");}}>Cancel edit</button>}</section>
  </div>;
}
