"use client";

import { useState } from "react";
import { fillLine, layouts, newDoc, sizes, type Size } from "@/lib/studio/doc";
import { goals, langs, motions, PACK_IMAGES, scenes, type Brief, type GoalId, type Kind, type Lang, type MotionId, type SceneId } from "@/lib/studio/recipes";
import { shrink } from "@/lib/studio/media";
import type { ProviderId } from "@/lib/studio/providers";
import { saveBlob } from "@/lib/studio/store";
import { AdCanvas } from "./AdCanvas";
import { BlobImg } from "./BrandPage";
import { serviceIds, services } from "./KeysPage";
import { go, useStudio } from "./Studio";

export function usePhotos() {
  const { brand, items } = useStudio();
  const made = items.flatMap((i) => (i.ask && i.kind === "image" && i.doc.media ? [i.doc.media.blob] : []));
  return [...new Set([...brand.photos, ...made])];
}

// `start` is the goal picked in the library, if there was one.
export function Create({ start }: { start?: string }) {
  const { brand, setBrand, keys, add, addPack, left, say } = useStudio();
  const photos = usePhotos();
  const [kind, setKind] = useState<Kind>(start === "video" ? "video" : "image");
  // Until they choose, people with an account get a pack.
  const [single, setSingle] = useState(start === "video" || start === "image");
  const [clip, setClip] = useState(false);
  const [goalId, setGoal] = useState<GoalId>(goals.find((g) => g.id === start)?.id ?? "intro");
  const [photo, setPhoto] = useState<string | null>(photos[0] ?? null);
  const [subject, setSubject] = useState("");
  const [detail, setDetail] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const [own, setOwn] = useState<string | null>(null);
  const [line, setLine] = useState(0);
  const [ai, setAi] = useState(false);
  const [scene, setScene] = useState<SceneId>("studio");
  const [motion, setMotion] = useState<MotionId>("reveal");
  const [count, setCount] = useState(1);
  const [size, setSize] = useState<Size>("4:5");
  const [wanted, setWanted] = useState<ProviderId | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const goal = goals.find((g) => g.id === goalId)!;
  const connected = serviceIds.filter((id) => keys[id]);
  const pack = !!left && !single;
  // The allowance is used first, and the person's own key when it runs out.
  const covered = !!left?.on && left.image >= PACK_IMAGES && (!clip || left.clip >= 1);
  const provider = wanted && keys[wanted] ? wanted : connected[0];
  const headline = own ?? fillLine(goal.lines[lang][line], subject, lang);
  const video = kind === "video";
  const total = video ? 1 : count;

  const build = (n = 0) =>
    newDoc({
      layout: layouts[n % layouts.length].id, font: brand.font, main: brand.main, on: brand.on, logo: brand.logo,
      media: photo ? { blob: photo, kind: "image" } : null,
      name: brand.name, headline, detail, cta: goal.cta[lang],
    });

  async function upload(f: File | undefined) {
    if (!f) return;
    setProblem("");
    try {
      const id = await saveBlob(await shrink(f));
      setBrand({ ...brand, photos: [id, ...brand.photos] });
      setPhoto(id);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That photo didn't open.");
    }
  }

  async function makePack() {
    if (!subject.trim()) return setProblem("Add the name of what you’re promoting.");
    if (!photo) return setProblem("Add a photo above. Every ad in the pack starts from it.");
    if (!covered && !provider) return go("keys");
    setProblem("");
    setBusy(true);
    try {
      await addPack({ goal: goalId, lang, subject, detail, photo, clip }, covered ? "ours" : provider!);
      go("library");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  async function make() {
    if (!subject.trim()) return setProblem("Add the name of what you’re promoting.");
    if (!photo && (!ai || video)) return setProblem(video && ai ? "An AI clip starts from a photo. Add one above." : "Add a photo above, or let AI make the picture.");
    if (ai && !provider) return go("keys");
    setProblem("");
    setBusy(true);
    try {
      const brief: Brief = { kind, goal: goalId, scene, motion, subject, business: brand.type, color: brand.main, hasPhoto: !!photo };
      let last = "";
      for (let n = 0; n < total; n++) {
        const doc = build(n);
        const item = await add({
          name: total > 1 ? `${subject.trim()} ${n + 1}` : subject.trim(),
          kind, size, status: ai ? "working" : "ready",
          doc: ai ? { ...doc, media: null } : doc,
          ...(ai && { ask: { provider: provider!, brief, photo } }),
        });
        last = item.id;
      }
      go(ai || total > 1 ? "library" : `edit-${last}`);
    } catch (err) {
      say(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  const pills = <T extends string | number>(legend: string, list: { id: T; label: string }[], value: T, set: (v: T) => void) => (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="pills">
        {list.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => set(o.id)}>{o.label}</button>)}
      </div>
    </fieldset>
  );
  const cards = <T extends string>(legend: string, list: { id: T; label: string; about: string }[], value: T, set: (v: T) => void) => (
    <fieldset className="field">
      <legend>{legend}</legend>
      <div className="cards">
        {list.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => set(o.id)}><b>{o.label}</b><span>{o.about}</span></button>)}
      </div>
    </fieldset>
  );
  const price = provider && services[provider][kind];

  return (
    <div className="two">
      <form className="form" onSubmit={(e) => { e.preventDefault(); pack ? makePack() : make(); }}>
        <h1>Create an ad</h1>
        {pills<Kind | "pack">("Output", [...(left ? [{ id: "pack" as const, label: "Full pack" }] : []), { id: "image", label: "Image" }, { id: "video", label: "Video" }], pack ? "pack" : kind, (k) => {
          setSingle(k !== "pack");
          if (k !== "pack") setKind(k);
        })}
        {pack && <p className="lead">Three different image ads from one photo. We write the words and choose the settings. You can edit everything afterwards.</p>}
        {pills("Goal", goals, goalId, (g) => { setGoal(g); setOwn(null); })}
        <fieldset className="field">
          <legend>Product reference</legend>
          <ul className="strip">
            <li><label className="add">Add photo<input type="file" accept="image/*" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} /></label></li>
            {photos.map((id, i) => (
              <li key={id}><button type="button" aria-pressed={photo === id} aria-label={`Photo ${i + 1}`} onClick={() => setPhoto(photo === id ? null : id)}><BlobImg id={id} alt="" /></button></li>
            ))}
          </ul>
        </fieldset>
        <div className="pair">
          <label className="field">
            <span>Product or service</span>
            <input value={subject} maxLength={60} placeholder="Tan leather handbag" onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className="field">
            <span>{goal.detail}</span>
            <input value={detail} maxLength={40} onChange={(e) => setDetail(e.target.value)} />
          </label>
        </div>
        {pills("Language", langs, lang, (l) => { setLang(l); setOwn(null); })}
        {pack && pills("Add a video clip?", [{ id: "no", label: "Images only" }, { id: "yes", label: "Add a clip" }], clip ? "yes" : "no", (v) => setClip(v === "yes"))}
        {!pack && <fieldset className="field">
          <legend>Headline</legend>
          <details className="suggestions"><summary>Suggested headlines</summary><div className="lines">
            {goal.lines[lang].map((l, i) => (
              <button key={l} type="button" aria-pressed={own === null && line === i} onClick={() => { setLine(i); setOwn(null); }}>{fillLine(l, subject, lang)}</button>
            ))}
          </div></details>
          <input aria-label="Headline" value={headline} maxLength={90} onChange={(e) => setOwn(e.target.value)} />
        </fieldset>}
        {!pack && cards(
          video ? "Movement" : "Picture",
          video
            ? [{ id: "own", label: "Move my photo", about: "Slow zoom, words slide in. Free." }, { id: "ai", label: "AI clip", about: "Films a new clip from your photo." }]
            : [{ id: "own", label: "Use my photo", about: "Your photo as it is. Free." }, { id: "ai", label: "AI picture", about: photo ? "Puts your product in a new setting." : "Makes a picture from the name." }],
          ai ? "ai" : "own",
          (v) => setAi(v === "ai"),
        )}
        {!pack && ai && !video && cards("Setting", scenes, scene, setScene)}
        {!pack && ai && video && cards("What happens", motions, motion, setMotion)}
        {(pack ? !covered : ai) && connected.length > 1 && pills("Made with", connected.map((id) => ({ id, label: services[id].name })), provider!, setWanted)}
        {!pack && !video && pills("Number of images", [1, 2, 3].map((n) => ({ id: n, label: String(n) })), count, setCount)}
        <div className="finish">
          {problem && <p role="alert">{problem}</p>}
          {(pack ? !covered : ai) && !provider ? (
            <><p>AI pictures and clips need a key. You add it once.</p><a className="btn main" href="#keys">Connect a key</a></>
          ) : pack ? (
            <>
              <button className="btn main" disabled={busy}>{busy ? "Starting…" : "Make my pack"}</button>
              <p>{covered
                ? `Uses ${PACK_IMAGES} images${clip ? " and 1 clip" : ""}. You have ${left!.image} images and ${left!.clip} ${left!.clip === 1 ? "clip" : "clips"} left.`
                : `About ${services[provider!].image} a picture${clip ? ` and ${services[provider!].video} for the clip` : ""}, from your ${services[provider!].name} balance. A picture that needs a second try is charged twice.`}</p>
            </>
          ) : (
            <>
              <button className="btn main" disabled={busy}>{total > 1 ? `Make ${total} ads` : `Make ${video ? "video" : "image"}`}</button>
              <p>{ai ? `About ${price}${total > 1 ? " each" : ""} from your ${services[provider!].name} balance.` : "Free · All three sizes included"}</p>
            </>
          )}
        </div>
      </form>
      <aside className="show">
        <h2>{pack ? "Pack layout" : video ? "Video layout" : "Image preview"}</h2>
        <div className="pills" role="group" aria-label="Preview size">
          {sizes.map((s) => <button key={s.id} type="button" aria-pressed={size === s.id} onClick={() => setSize(s.id)}>{s.label}</button>)}
        </div>
        <div className="fit" data-size={size}><AdCanvas doc={build()} size={size} label="Preview of your ad" /></div>
        {pack && <p>This shows your brand and photo. The three ads will each look and read differently.</p>}
        {!pack && ai && <p>AI will replace the photo. The words stay as shown.</p>}
      </aside>
    </div>
  );
}
