"use client";

import { useEffect, useRef, useState } from "react";
import { sizes, type Size } from "@/lib/studio/doc";
import { exportHyperframes } from "@/lib/studio/hyperframes-export";
import { exportVideo } from "@/lib/studio/media";
import type { Item } from "@/lib/studio/store";
import { viewLabels } from "@/lib/studio/ugc";

const reason = (e: unknown) => (e instanceof Error ? e.message : "Please try again.");

// A finished video, put together in this browser for the size and captions the person wants.
export function FinishedAd({ item }: { item: Item }) {
  const [url, ready] = useState("");
  const [extension, format] = useState("");
  const [status, message] = useState("Preparing the ad…");
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [projectExport, setProjectExport] = useState("");
  const player = useRef<HTMLVideoElement>(null);
  const [size, resize] = useState<Size>("9:16");
  const [captions, caption] = useState(item.doc.shots?.some(s=>s.words) ?? true);
  const [cta, setCta] = useState("");
  const [headline, setHeadline] = useState("");
  const [original, useOriginal] = useState(false);
  const doc = JSON.stringify({ ...item.doc,
    texts: item.doc.texts.map(t => t.role === "cta" && cta ? { ...t, text: cta } :
      t.role === "headline" && headline ? { ...t, text: headline } : t),
    shots: item.doc.shots?.map(s => ({
    ...s, ...(original && s.view === "in-hand" && { originalFallback: true }),
    ...(captions ? {words:s.words || s.line || ""} : { words: "", cues: [] }),
  })) });
  async function handoff(){
    if(projectExport==="Preparing project…")return;
    setProjectExport("Preparing project…");
    try{const zip=await exportHyperframes(JSON.parse(doc),size);const href=URL.createObjectURL(zip);const a=document.createElement("a");a.href=href;a.download="credstacks-hyperframes.zip";a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);setProjectExport("Project downloaded.");}catch(e){setProjectExport(reason(e));}
  }
  useEffect(() => {
    ready("");
    fail("");
    message("Preparing the ad…");
    let stopped = false;
    let file = "";
    const timer = setTimeout(() => {
      exportVideo(JSON.parse(doc), size, progress => {
        if (stopped) throw Error("Preview closed");
        message("Assembling ad · " + Math.round(progress * 100) + "%");
      }).then(blob => {
        if (stopped) return;
        format(blob.type.includes("webm") ? "webm" : "mp4");
        file = URL.createObjectURL(blob);
        ready(file);
      }).catch(e => { if (!stopped) fail(reason(e)); });
    }, 100);
    return () => { stopped = true; clearTimeout(timer); if (file) URL.revokeObjectURL(file); };
  }, [doc, attempt, size]);
  return <section className="sbFinished" aria-label="Your video">
    <div className="sbTools">
      <select aria-label="Download size" value={size} onChange={e => resize(e.target.value as Size)}>
        {sizes.map(s => <option key={s.id} value={s.id}>{s.label} · {s.id}</option>)}
      </select>
      <label className="csTick"><input type="checkbox" checked={captions} onChange={e => caption(e.target.checked)} /> Captions</label>
      {!item.doc.handsOn && item.doc.shots?.some(s => s.view === "in-hand" && !s.originalFallback) &&
        <label className="csTick"><input type="checkbox" checked={original} onChange={e => useOriginal(e.target.checked)} /> Replace in-hand shot with original photo</label>}
    </div>
    <details className="csMore">
      <summary>End card variations · 0 credits</summary>
      <div className="csFieldsRow"><label>Headline<select value={headline} onChange={e => setHeadline(e.target.value)}>
        <option value="">Original headline</option>
        {item.doc.shots?.map((s, i) => s.line && s.line.length <= 70 && <option key={i} value={s.line}>{s.line}</option>)}
      </select></label>
      <label>Call to action<select value={cta} onChange={e => setCta(e.target.value)}>
        <option value="">Original button</option>
        {["Learn more", "Shop now", "View product", "अभी देखें", "Abhi dekhein"].map(t => <option key={t}>{t}</option>)}
      </select></label></div>
    </details>
    {error ? <><p role="alert">{error}</p><button type="button" className="btn" onClick={() => { fail(""); retry(n => n + 1); }}>Retry assembly · 0 credits</button></>
      : url ? <><video ref={player} controls playsInline onError={()=>fail("This browser could not play the assembled video. Retry assembly or open this project on another device.")} src={url} />
        <div aria-label="Jump to a scene" role="group" className="sbTools">
          {item.doc.shots?.map((s, i) => <button key={i} type="button" className="link" onClick={() => {
            if (!player.current) return;
            player.current.currentTime = item.doc.shots!.slice(0, i).reduce((sum, part) => sum + part.seconds, 0);
            void player.current.play().catch(() => {});
          }}>{i + 1} · {item.doc.handsOn && s.view ? viewLabels[s.view] : s.originalFallback || (original && s.view === "in-hand") ? "Original photo" : s.moving ? "Product demo" : s.view ? viewLabels[s.view] : "Shot"}</button>)}
        </div>
        <a className="btn main" href={url} download={item.name + "-" + size.replace(":", "x") + (captions ? "-captioned" : "-clean") + "." + extension}>Download {extension.toUpperCase()}</a></>
      : <p role="status">{status} · Keep this tab open</p>}
    <button type="button" className="link" disabled={projectExport==="Preparing project…"} onClick={handoff}>Export editable HyperFrames project · 0 credits</button>
    {projectExport && <small role="status">{projectExport}</small>}
    <small>{item.doc.ai?"AI presenter · ":""}Review the product and publishing disclosures.</small>
  </section>;
}
