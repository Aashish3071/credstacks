"use client";

import { useEffect, useState, type DragEvent } from "react";
import type { GoalId, Lang } from "@/lib/studio/recipes";
import { shrink } from "@/lib/studio/media";
import { saveBlob } from "@/lib/studio/store";
import { ArtDirector, type CreativeState } from "./ArtDirector";
import type { Size } from "@/lib/studio/doc";
import type { StyleId } from "@/lib/studio/edit-style";
import { go, useStudio } from "./Studio";
import { SymbolIcon } from "./Symbol";
import { VideoUpload } from "./VideoUpload";

export function usePhotos() {
  const { brand, items } = useStudio();
  const productPhotos = (brand.entries ?? []).flatMap(e => e.kind === "Products" && e.photo ? [e.photo] : []);
  const made = items.flatMap((i) => (i.ask && i.kind === "image" && i.doc.media ? [i.doc.media.blob] : []));
  return [...new Set([...brand.photos, ...productPhotos, ...made])];
}

export type Draft = {
  avatar?: import("@/lib/studio/avatar").AvatarChoice;
  mark?: import("./LogoControl").LogoChoice;
  subject: string;
  detail: string;
  photo?: string | null;
  goal: GoalId | null;
  lang: Lang;
  mode?: "auto"|"custom";
  reuseStyle?: boolean;
  format?: "image"|"video"|"ugc";
  size?: Size;
  prompt?: string;
  source?: string;
  importedPhoto?: string | null;
  creative?: CreativeState;
  // Chosen in the row under the prompt.
  look?: string[];
  seconds?: 15 | 30;
  // Put on the next video opened in the editor.
  editStyle?: StyleId | "auto" | null;
};
export const blank: Draft = {subject:"",detail:"",photo:null,goal:null,lang:"en"};

const kinds = [["image","Static ad","image"],["video","Product video","video"],["ugc","UGC ad","person"]] as const;

export function Create({route,sample}:{route:string; sample?:Pick<Draft,"format"|"prompt">}) {
  const { brand, setBrand, say, draft } = useStudio();

  const [d, setDraft] = useState<Draft>(() => ({...(draft.current ?? blank),
    format:route==="ugc" ? "ugc" : route==="video" || route==="motion" ? "video" : route==="static" ? "image" : draft.current?.format ?? "image"
  }));
  const [link, setLink] = useState("");
  const [linkOpen, open] = useState(false);
  useEffect(() => {
    if (!sample) return;
    setDraft(was=>({...was,...sample,creative:undefined}));
    setFailedUrl("");
    setProblem("");
    document.getElementById("csPrompt")?.focus();
  },[sample]);
  const [failedUrl, setFailedUrl] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const photo = d.photo ?? null;
  const upload = route === "upload";
  useEffect(() => { draft.current = d; }, [d,draft]);

  function set(change: Partial<Draft>) {
    setFailedUrl("");
    setProblem("");
    setDraft(was => {
      const next = {...was,...change};
      if (was.creative && (next.mark !== was.mark || next.photo !== was.photo || next.subject !== was.subject || next.detail !== was.detail || next.prompt !== was.prompt || next.format !== was.format || next.size !== was.size)) {
        const c = was.creative;
        next.creative = {...c, inspiration:next.photo!==was.photo || next.format!==was.format ? undefined : c.inspiration, options:[], selected:-1, intent:{...c.intent,facts:next.detail,style:next.prompt ?? ""},
          custom:{...c.custom, scene:""}};
      }
      return next;
    });
  }

  async function storePhoto(file: Blob) {
    const id = await saveBlob(await shrink(file));
    setBrand({...brand, photos:[id,...brand.photos]});
    return id;
  }
  async function takePhoto(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    try { set({photo:await storePhoto(file)}); }
    catch { setProblem("Couldn’t load this photo. Try another image."); }
    finally { setBusy(false); }
  }
  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void takePhoto([...e.dataTransfer.files].find(f=>f.type.startsWith("image/")));
  }

  async function importProduct(url:string) {
    if (busy) return;
    setFailedUrl("");
    setProblem("");
    setBusy(true);
    try {
      const response = await fetch("/api/studio/brand/website", {method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify({url,product:true})});
      if (response.status===401) throw new Error("Sign in again to import a product link.");
      if (response.status===503) throw new Error("Product import requires a connected Studio account. You can still prepare your brief here.");
      if (response.status===400) throw new Error("Couldn’t read this listing. Try a public HTTPS link, or use a photo and description.");
      if (!response.ok) throw new Error("Product import is unavailable right now. Try again later.");
      const data = await response.json();
      const uploaded = photo === d.importedPhoto ? null : photo;
      const id = !uploaded && data.photoData?.startsWith("data:image/jpeg;base64,") ? await storePhoto(await (await fetch(data.photoData)).blob()) : null;
      set({source:url,prompt:d.prompt?.replace(url,"").trim(),subject:String(data.name || "").slice(0,80),detail:String(data.description || "").slice(0,300),photo:uploaded ?? id, importedPhoto:id});
      open(false);
      setLink("");
      say(uploaded || id ? "Review the imported product and details." : "Imported text only. Add a reference photo to match your packaging.");
    } catch (e) { open(false); setLink(""); setFailedUrl(url); setProblem(e instanceof Error ? e.message : "Import failed."); }
    finally { setBusy(false); }
  }

  return <div className="csMake">
    <div className="studioCreateHead"><h1>What do you want to make?</h1><p>{upload ? "Upload a clip or pick an ad you already made. Editing uses no credits." : "Describe it, or paste a product link. The rest is optional."}</p></div>
    <div className="studioKinds" role="group" aria-label="Choose what to make">
      {kinds.map(([id,label,icon])=><button key={id} type="button" disabled={busy} aria-pressed={!upload && (d.format ?? "image")===id} onClick={()=>upload ? go(id==="image" ? "static" : id) : set({format:id})}><SymbolIcon name={icon}/>{label}</button>)}
      <button type="button" disabled={busy} aria-pressed={upload} onClick={()=>go("upload")}><SymbolIcon name="cut"/>Edit a video</button>
    </div>
    {upload ? <VideoUpload/> : <><div data-over={over || undefined} onDragOver={e=>{e.preventDefault();setOver(true);}} onDragLeave={()=>setOver(false)} onDrop={drop}>
      {linkOpen && <form className="csImport" onSubmit={e=>{e.preventDefault();void importProduct(link.trim());}}>
        <input type="url" autoFocus required aria-label="Product URL" placeholder="https://…" value={link} disabled={busy} onChange={e=>setLink(e.target.value)}/>
        <button className="btn main" disabled={busy}>Import product</button>
        <button type="button" className="btn" disabled={busy} onClick={()=>{setLink("");open(false);}}>Cancel</button>
      </form>}
      {d.source && <div className="csFiles">
        {d.source && <button disabled={busy} aria-label="Remove imported details" onClick={()=>set({source:undefined,subject:"",detail:"",photo:photo===d.importedPhoto ? null : photo,importedPhoto:null})}><span>{d.source}</span> ×</button>}
      </div>}
      {d.source && <small>Check the product photo, variant and claims before generating. Open Product below to change them.</small>}
      <ArtDirector d={d} photo={photo} set={set} busy={busy} pendingLink={linkOpen} setBusy={setBusy} fail={setProblem}
        takePhoto={takePhoto} addLink={()=>open(true)} importProduct={importProduct}/>
    </div>
    {problem && <p role="alert" id="problem">{problem}
      {failedUrl && <>
        {" "}<button type="button" className="link" disabled={busy} onClick={()=>{
          set({prompt:d.prompt?.replace(failedUrl,"").trim()});
          setLink("");open(false);
          document.getElementById("csPrompt")?.focus();
        }}>Keep brief and use a photo</button>
        {" "}<button type="button" className="link" disabled={busy} onClick={()=>{set({prompt:d.prompt?.replace(failedUrl,"").trim()});setLink(failedUrl);open(true);}}>Edit link</button>
      </>}
    </p>}</>}
  </div>;
}
