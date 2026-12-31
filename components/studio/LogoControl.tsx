"use client";

import { useRef, useState } from "react";
import { saveBlob } from "@/lib/studio/store";
import { shrinkLogo } from "@/lib/studio/media";
import { BlobImg } from "./BrandPage";
import { useStudio } from "./Studio";

export type LogoChoice = {logo:string|null; logoColor?:string; blendLogo?:boolean};

export function LogoControl({value,onChange,onBusy,editor=false}:{
  value:LogoChoice; onChange:(v:LogoChoice)=>void; onBusy?:(busy:boolean)=>void; editor?:boolean;
}) {
  const {brand,setBrand}=useStudio();
  const input=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function upload(file:File) {
    setBusy(true);
    onBusy?.(true);
    setError("");
    try {
      if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>10*1024*1024)
        throw Error("Choose a PNG, JPG or WebP logo up to 10 MB.");
      const {blob,color}=await shrinkLogo(file);
      const logo=await saveBlob(blob);
      const logoColor=color??"#222222";
      setBrand({...brand,logo,logoColor});
      onChange({logo,logoColor,blendLogo:value.blendLogo});
    } catch(e) { setError(e instanceof Error?e.message:"Couldn’t save this logo."); }
    finally {setBusy(false);onBusy?.(false);}
  }
  return <div className="csBrandMark" aria-busy={busy}>
    <input hidden ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload logo" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";if(file) void upload(file);
    }}/>
    {value.logo && <BlobImg key={value.logo} id={value.logo} alt="Selected logo"/>}
    <button type="button" disabled={busy} onClick={()=>input.current?.click()}>{busy?"Uploading…":value.logo?"Replace logo":"＋ Add logo"}</button>
    {!value.logo && brand.logo && <button type="button" disabled={busy} onClick={()=>onChange({logo:brand.logo,logoColor:brand.logoColor??brand.main})}>Use saved logo</button>}
    {value.logo && <>
      <label><input type="checkbox" disabled={busy} checked={!!value.blendLogo} onChange={e=>onChange({...value,blendLogo:e.target.checked})}/>Blend with creative</label>
      {value.blendLogo && <label><input aria-label="Logo accent colour" type="color" value={value.logoColor??"#222222"} onChange={e=>onChange({...value,logoColor:e.target.value})}/>{editor?"Accent":"Scene & accent"}</label>}
      <button type="button" disabled={busy} onClick={()=>onChange({logo:null,blendLogo:false,logoColor:undefined})}>Remove logo</button>
    </>}
    {error && <span role="alert">{error}</span>}
  </div>;
}
