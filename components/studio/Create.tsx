"use client";

import { useEffect, useState, type DragEvent } from "react";
import type { GoalId, Lang } from "@/lib/studio/recipes";
import { shrink } from "@/lib/studio/media";
import { saveBlob } from "@/lib/studio/store";
import { ArtDirector, type CreativeState } from "./ArtDirector";
import { BlobImg } from "./BrandPage";
import { Chip } from "./Chip";
import { useStudio } from "./Studio";

export function usePhotos() {
  const { brand, items } = useStudio();
  const productPhotos = (brand.entries ?? []).flatMap(e => e.kind === "Products" && e.photo ? [e.photo] : []);
  const made = items.flatMap((i) => (i.ask && i.kind === "image" && i.doc.media ? [i.doc.media.blob] : []));
  return [...new Set([...brand.photos, ...productPhotos, ...made])];
}

export type Draft = {
  subject: string;
  detail: string;
  photo?: string | null;
  goal: GoalId | null;
  lang: Lang;
  creative?: CreativeState;
};
export const blank: Draft = {subject:"",detail:"",photo:null,goal:null,lang:"en"};

export function Create() {
  const { brand, setBrand, say, draft } = useStudio();
  const photos = usePhotos();
  const [d, setDraft] = useState<Draft>(() => draft.current ?? blank);
  const [link, setLink] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const photo = d.photo ?? null;
  useEffect(() => { draft.current = d; }, [d,draft]);

  function set(change: Partial<Draft>) {
    setProblem("");
    setDraft(was => {
      const next = {...was,...change};
      if (was.creative && (next.photo !== was.photo || next.subject !== was.subject || next.detail !== was.detail)) {
        const c = was.creative;
        next.creative = {...c, options:[], selected:-1, intent:{...c.intent,facts:next.detail},
          custom:{...c.custom, scene:"", headline:c.custom.headline === was.subject ? next.subject : c.custom.headline}};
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

  async function importProduct() {
    if (busy) return;
    setProblem("");
    setBusy(true);
    try {
      const response = await fetch("/api/studio/brand/website", {method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify({url:link.trim(),product:true})});
      if (!response.ok) throw new Error("Couldn’t read this listing. Add a photo or describe your product.");
      const data = await response.json();
      const id = data.photoData?.startsWith("data:image/jpeg;base64,") ? await storePhoto(await (await fetch(data.photoData)).blob()) : null;
      set({subject:String(data.name || "").slice(0,80),detail:String(data.description || "").slice(0,300),photo:id});
      setLink("");
      say(id ? "Review the imported product and details." : "Imported text only. Add a reference photo to match your packaging.");
    } catch (e) { setProblem(e instanceof Error ? e.message : "Import failed."); }
    finally { setBusy(false); }
  }

  return <div className="make">
    <h1>Static ad</h1>
    <p className="lead">Import a product link, upload an image or write a prompt. Combine them for more control.</p>
    <form className="wsImport" onSubmit={e=>{ e.preventDefault(); void importProduct(); }}>
      <input type="url" aria-label="Product URL" placeholder="Paste a product URL" disabled={busy} required value={link} onChange={e=>setLink(e.target.value)}/>
      <button className="btn" disabled={busy || !link.trim()}>Import product</button>
    </form>
    <div className="composer" data-over={over || undefined} onDragOver={e=>{e.preventDefault();setOver(true);}} onDragLeave={()=>setOver(false)} onDrop={drop}>
      <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
            <div className="say">
              {photo || photos.length ? (
                <Chip label="Photo" value={photo ? "Change" : "Add photo"} face={photo ? <BlobImg id={photo} alt="" /> : undefined}>
                  {(close) => (
                    <>
                      <ul className="strip">
                        <li><label className="add">Add photo<input type="file" accept="image/*" onChange={(e) => { takePhoto(e.target.files?.[0]).then(close); e.target.value = ""; }} /></label></li>
                        {photos.map((id, i) => (
                          <li key={id}><button type="button" aria-pressed={photo === id} aria-label={`Photo ${i + 1}`} onClick={() => { set({ photo: id }); close(); }}><BlobImg id={id} alt="" /></button></li>
                        ))}
                      </ul>
                      <button type="button" className="link" onClick={() => { close(); set({ photo: null }); }}>Remove photo</button>
                    </>
                  )}
                </Chip>

              ) : (
                <label className="well add"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg>Add photo<input type="file" accept="image/*" onChange={(e) => { takePhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
              )}
              <div className="lines">
                <input className="subject" aria-label="Product or service" aria-describedby={problem ? "problem" : undefined} value={d.subject} maxLength={80} placeholder="Product or service (optional)" onChange={(e) => set({ subject: e.target.value })} />
                <label><span>Product facts or offer</span><input value={d.detail} maxLength={300} placeholder="Optional" onChange={(e) => set({ detail: e.target.value })} /></label>
              </div>
            </div>
      </fieldset>
      {link.trim() && <p role="status">Import the link above or clear it to use the brief below.</p>}
      <ArtDirector d={d} photo={photo} set={set} busy={busy} pendingLink={!!link.trim()} setBusy={setBusy} fail={setProblem}/>
    </div>
    {problem && <p role="alert" id="problem">{problem}</p>}
  </div>;
}
