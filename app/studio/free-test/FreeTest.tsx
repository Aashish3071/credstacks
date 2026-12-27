"use client";

import { useEffect, useState } from "react";
import { timedShots, testPlans, shotBrief, testEstimate, SHOT_LENGTH, type AdFormat } from "@/lib/studio/free-test";
import { newDoc, type Doc, type Size } from "@/lib/studio/doc";
import { exportImage, exportVideo, inspectVideo, openPicture } from "@/lib/studio/media";

type Clip = { file: Blob; name: string; seconds: number; audio: boolean };
type Draft = { subtitles?: string; hands?: boolean; format: AdFormat; product: string; detail: string; cta: string; photo?: Blob; selected: number; clips: (Clip | null)[]; size: Size };
const empty = (): Draft => ({ format: "ugc", product: "", detail: "", cta: "Shop now", selected: 0, clips: [null, null, null], size: "9:16" });
const db = () => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open("credstacks-free-test-v1", 1);
  request.onupgradeneeded = () => request.result.createObjectStore("drafts");
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function access(account: string, value?: Draft): Promise<Draft | undefined> {
  const database = await db();
  try {
    return await new Promise((resolve, reject) => {
      const tx = database.transaction("drafts", value ? "readwrite" : "readonly");
      const store = tx.objectStore("drafts");
      const req = value ? store.put(value, account) : store.get(account);
      tx.oncomplete = () => resolve(value ? undefined : req.result);
      tx.onabort = tx.onerror = () => reject(tx.error);
    });
  } finally { database.close(); }
}
function Preview({ file, video }: { file: Blob; video?: boolean }) {
  const [url, set] = useState("");
  useEffect(() => {
    const current = URL.createObjectURL(file);
    set(current);
    return () => URL.revokeObjectURL(current);
  }, [file]);
  if (!url) return null;
  return video ? <video src={url} controls playsInline preload="metadata" /> : <img src={url} alt="Original product" />;
}

export function FreeTest({ account }: { account: string }) {
  const [draft, set] = useState<Draft>(empty);
  const [ready, setReady] = useState(false);
  const [saveStatus, saved] = useState("");
  const [error, report] = useState("");
  const [busy, working] = useState(false);
  const [reviewed, review] = useState(false);
  const [progress, advance] = useState(0);
  const [output, rendered] = useState<Blob>();
  useEffect(() => {
    let active = true;
    access(account).then(d => { if (active && d) set(d.format === "ugc" && d.selected === 2 && !d.hands ? { ...d, selected: 0 } : d); }, () => { if (active) saved("Browser storage unavailable. Drafts cannot be resumed."); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [account]);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    saved("Saving draft…");
    access(account, draft).then(() => { if (active) saved("Saved on this browser"); }, () => { if (active) saved("Could not save — keep this tab open."); });
    return () => { active = false; };
  }, [account, draft, ready]);

  const plans = testPlans(draft.product, draft.detail, draft.cta, draft.format);
  const plan = plans[draft.selected] ?? plans[0];
  const hands = draft.format === "ugc" && draft.hands === true;
  const quote = testEstimate(draft.format);
  const video = draft.format !== "static";
  const complete = !!draft.product.trim() && !!draft.photo &&
    (!video || draft.clips.every((c, i) => c && c.seconds + 0.08 >= (plan.shots[i].seconds ?? SHOT_LENGTH) && (!plan.shots[i].spoken || c.audio)));
  function change(patch: Partial<Draft>) {
    rendered(undefined);
    if (patch.clips) review(false);
    set(d => ({ ...d, ...patch }));
  }
  function choose(format: AdFormat, selected = 0) {
    if (draft.clips.some(Boolean) && !window.confirm("Change concept and clear the imported clips?")) return;
    change({ format, selected, subtitles: "", hands: format === "ugc" && selected === 2, clips: [null, null, null], size: format === "static" ? "4:5" : "9:16" });
  }
  async function upload(file: File | undefined, index?: number) {
    if (!file) return;
    report(""); working(true);
    try {
      if (file.size > (index === undefined ? 20 : 100) * 1024 * 1024) throw Error("File is too large for a browser test draft.");
      if (index === undefined) {
        await openPicture(file);
        change({ photo: file });
      } else {
        const info = await inspectVideo(file);
        const minimum = plan.shots[index].seconds ?? SHOT_LENGTH;
        if (info.seconds + 0.08 < minimum) throw Error("Use a clip at least " + minimum + " seconds long.");
        if (plan.shots[index].spoken && !info.audio) throw Error("This presenter shot needs a decodable audio track.");
        change({ clips: draft.clips.map((c, i) => i === index ? { file, name: file.name, ...info } : c) });
      }
    } catch (e) { report(e instanceof Error ? e.message : "Could not load media."); }
    finally { working(false); }
  }
  async function make() {
    if (!complete || busy || (video && !reviewed)) return;
    working(true); report(""); rendered(undefined); advance(0);
    try {
      const resolve = async (id: string) => id === "product" ? draft.photo ?? null : draft.clips[Number(id)]?.file ?? null;
      const doc: Doc = newDoc({ layout: video ? "minimal" : "overlay", font: "sans", main: "#171717", on: "#ffffff", logo: null,
        media: video ? { kind: "video", blob: "0", poster: "product" } : { kind: "image", blob: "product" },
        name: draft.product, headline: draft.product, detail: draft.detail, cta: draft.cta });
      if (video) {
        doc.shots = plan.shots.map((s, i) => ({ blob: String(i), seconds: hands ? [15, 6, 9][i] : SHOT_LENGTH, words: s.caption }));
        doc.shots = timedShots(doc.shots, draft.subtitles ?? "");
        doc.ai = draft.format === "ugc";
        doc.importedDemo = doc.ai;
        doc.ending = !hands;
      }
      rendered(video ? await exportVideo(doc, draft.size, advance, { resolve, imported: true, hands }) : await exportImage(doc, draft.size, resolve));
    } catch (e) { report(e instanceof Error ? e.message : "Export failed."); }
    finally { working(false); }
  }
  function download() {
    if (!output) return;
    const url = URL.createObjectURL(output);
    const a = document.createElement("a");
    a.href = url; a.download = "credstacks-test." + (output.type === "image/png" ? "png" : output.type === "video/webm" ? "webm" : "mp4");
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  if (!ready) return <main className="ft">Opening your local test draft…</main>;
  return <main className="ft">
    <header><a href="/studio">← Studio</a><span role="status">{saveStatus}</span></header>
    <h1>Free ad testing</h1>
    <p>Test the Credstacks ad editor and exporter. No paid model calls or Studio credits. For video, bring clips you generate separately using your available fal Agent allowance. The allowance is not an API credit or guaranteed to be free.</p>
    <div className="ft-tabs" role="group" aria-label="Advertising format">
      {(["static", "video", "ugc"] as const).map(f => <button key={f} disabled={busy} aria-pressed={draft.format === f} onClick={() => choose(f)}>{{ static: "Static ad", video: "Video ad", ugc: "UGC ad" }[f]}</button>)}
    </div>
    <div className="ft-grid">
      <section><h2>Product brief</h2>
        <label>Product name<input value={draft.product} maxLength={60} disabled={busy} onChange={e => change({ product: e.target.value })} /></label>
        <label>Verified detail<input value={draft.detail} maxLength={80} disabled={busy} onChange={e => change({ detail: e.target.value })} /></label>
        <label>Call to action<input value={draft.cta} maxLength={24} disabled={busy} onChange={e => change({ cta: e.target.value })} /></label>
        <label>Original product photo<input type="file" accept="image/*" disabled={busy} onChange={e => void upload(e.target.files?.[0])} /></label>
        {draft.photo && <Preview file={draft.photo} />}
        <label>Export size<select value={draft.size} disabled={busy} onChange={e => change({ size: e.target.value as Size })}><option value="9:16">9:16 Reels / TikTok</option><option value="4:5">4:5 Feed</option><option value="1:1">1:1 Square</option></select></label>
      </section>
      <section><h2>Test estimate</h2><strong className="ft-cost">$0 in Credstacks</strong><p>{quote.studioCredits} clip credits · {video ? quote.shots + " imported clips · " + quote.seconds + "s total" : "PNG export"}</p>
        <p>Drafts and media stay on this browser, not in My ads. Export does not validate claims or the quality of generated imagery.</p>
        {video && <a href="https://fal.ai" target="_blank" rel="noreferrer">Open fal Agent ↗</a>}
        <button disabled={busy} onClick={() => { if (window.confirm("Clear this local test draft and its media?")) { set(empty()); review(false); rendered(undefined); report(""); } }}>Clear local draft</button>
      </section>
    </div>
    {video && <section><h2>Choose an ad direction</h2><p>These are local test templates, not AI-generated storyboard suggestions. Customize the prompt in fal Agent.</p>
      <div className="ft-plans">{plans.map((p, i) => <button key={p.title} disabled={busy} aria-pressed={draft.selected === i} onClick={() => i !== draft.selected && choose(draft.format, i)}><b>{p.title}</b><span>{p.shots[0].direction}</span></button>)}</div>
      <h2>Import your shots · {draft.clips.filter(Boolean).length}/3</h2>
      <div className="ft-plans">{plan.shots.map((shot, i) => <article key={i}>
        <b>Shot {i + 1} · {shot.seconds ?? SHOT_LENGTH}s</b><p>{shot.direction}</p>
        <details><summary>Prompt for fal Agent</summary><textarea readOnly rows={7} value={shotBrief(plan, draft.product, draft.detail, i)} /></details>
        <label>Import clip<input type="file" disabled={busy || !draft.product.trim() || !draft.photo} accept="video/*" onChange={e => void upload(e.target.files?.[0], i)} /></label>
        {draft.clips[i] && <><Preview file={draft.clips[i]!.file} video /><small>{draft.clips[i]!.name} · {draft.clips[i]!.seconds.toFixed(1)}s · {draft.clips[i]!.audio ? "Audio track" : "No audio"}</small><button disabled={busy} onClick={() => change({ clips: draft.clips.map((c, j) => j === i ? null : c) })}>Remove</button></>}
      </article>)}</div>
      <label>Timed captions (optional SRT)
        <textarea rows={3} disabled={busy} value={draft.subtitles ?? ""} onChange={e => change({subtitles:e.target.value})} placeholder="Paste SRT for the final edit. Leave blank for shot captions." />
      </label>
      <p>{hands ? "Import two 15-second presenter takes and a 6-second demonstration. The demo replaces the first six seconds of the closing picture while its narration continues. Preview the hands, packaging and speech." : "Review the product and audio. Studio uses nine seconds per clip and a three-second product end card."}</p>
    </section>}
    {error && <p role="alert" className="ft-error">{error}</p>}
    <section><h2>Preview & export</h2>
      {video && <label className="ft-check"><input type="checkbox" checked={reviewed} disabled={busy || !complete} onChange={e => review(e.target.checked)} />
        <span>I watched every clip to the end. Nobody has more than two hands, and the product looks like my photo. Credstacks doesn’t check imported clips.</span></label>}
      <button className="ft-primary" disabled={!complete || busy || (video && !reviewed)} onClick={() => void make()}>{busy ? "Working… " + Math.round(progress * 100) + "%" : video ? "Assemble 30-second ad" : "Build static ad"}</button>
      {output && <div className="ft-output"><Preview file={output} video={video} /><button className="ft-primary" onClick={download}>Download {output.type === "video/webm" ? "WebM" : video ? "MP4" : "PNG"}</button></div>}
    </section>
  </main>;
}
