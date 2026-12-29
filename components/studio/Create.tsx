"use client";

import { CREDIT_MEANING, IMAGE_CREDITS, PRODUCT_VIDEO_CREDITS, SINGLE_CLIP_CREDITS, videoCredits, videoSeconds } from "@/lib/studio/credits";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { fillLine, newDoc, readFacts } from "@/lib/studio/doc";
import { angleHeadlines, creativeBrief } from "@/lib/studio/creative";
import { chooseLayouts } from "@/lib/studio/choose";
import { lookAt, type Look } from "@/lib/studio/look";
import { goals, langs, motions, PACK_IMAGES, scenes, type Brief, type GoalId, type Lang, type MotionId, type SceneId } from "@/lib/studio/recipes";
import { pictureOf, shrink } from "@/lib/studio/media";
import { saveBlob } from "@/lib/studio/store";
import { VIDEO_SECONDS, type Concept } from "@/lib/studio/story";
import * as api from "@/lib/studio/api";
import { ArtDirector, type CreativeState } from "./ArtDirector";
import { AdCanvas } from "./AdCanvas";
import { BlobImg } from "./BrandPage";
import { Chip, Options, type Option } from "./Chip";
import { go, useStudio } from "./Studio";

export function usePhotos() {
  const { brand, items } = useStudio();
  const productPhotos = (brand.entries ?? []).flatMap(e => e.kind === "Products" && e.photo ? [e.photo] : []);
  const made = items.flatMap((i) => (i.ask && i.kind === "image" && i.doc.media ? [i.doc.media.blob] : []));
  return [...new Set([...brand.photos, ...productPhotos, ...made])];
}

// story: a product video of several AI shots, planned first as three concepts to choose from.
type Format = "image" | "video" | "pack" | "story";
export type Draft = {
  creative?: CreativeState;
  manual?: boolean;
  subject: string;
  detail: string;
  // The idea picked from the gallery. Without one, the ad introduces the product.
  goal: GoalId | null;
  // Undefined until they choose, so the newest photo is used.
  photo?: string | null;
  // Null until they choose, because what suits them depends on their allowance.
  format: Format | null;
  scene: SceneId | "own";
  motion: MotionId | "own";
  clip: boolean;
  lang: Lang;
  line: number;
  own: string | null;
  count: "1" | "2" | "3";
};
export const blank: Draft = { subject: "", detail: "", goal: null, format: null, scene: "own", motion: "own", clip: false, lang: "en", line: 0, own: null, count: "1" };

export function Create({ motion }: { motion: boolean }) {
  const { brand, setBrand, add, addPack, left, say, draft } = useStudio();
  const photos = usePhotos();
  const [d, setDraft] = useState<Draft>(() => ({ ...blank, ...draft.current, format: motion ? "video" : "image", motion: "own", scene: "own", count: "1" }));
  const [link, setLink] = useState("");
  const [variant, choose] = useState(0);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const words = useRef<HTMLInputElement>(null);
  const set = (change: Partial<Draft>) => {
    setProblem("");
    setDraft(was => {
      const next = { ...was, ...change };
      if ((motion || was.manual) && next.photo === undefined && !was.subject && next.subject) next.photo = photos[0] ?? null;
      if (was.creative && (next.photo !== was.photo || next.subject !== was.subject || next.detail !== was.detail)) {
        const c = was.creative;
        next.creative = {...c, options:[], selected:-1, intent:{...c.intent,facts:next.detail},
          custom:{...c.custom, scene:"", headline:c.custom.headline === was.subject ? next.subject : c.custom.headline}};
      }
      return next;
    });
  };
  useEffect(() => {
    draft.current = d;
  }, [d, draft]);

  const goal = goals.find((g) => g.id === (d.goal ?? "intro"))!;
  // AI pictures and clips are paid with the account's credits.
  const covers = (clip: boolean) => !!left?.on && left.credit >= PACK_IMAGES * IMAGE_CREDITS + (clip ? SINGLE_CLIP_CREDITS : 0);
  // Nothing that costs money is chosen for them.
  const format = (d.format === "pack" || d.format === "story") && !left ? "image" : (d.format ?? (covers(false) ? "pack" : "image"));
  const directed = !motion && !d.manual;
  const pack = format === "pack";
  const story = format === "story";
  const video = format === "video";
  const covered = covers(d.clip);
  const look = video ? d.motion : d.scene;
  const ai = story || (!pack && look !== "own");
  const photo = d.photo === undefined ? (d.subject || directed ? null : photos[0] ?? null) : d.photo;
  const total = video || pack || story ? 1 : Number(d.count);
  const paid = pack || ai;
  // The concepts for a product video, once asked for. They are for this photo and these words only.
  const [ideas, setIdeas] = useState<{ key: string; list: Concept[] } | null>(null);
  const ideasKey = JSON.stringify([photo, d.subject.trim(), d.detail, goal.id, d.lang]);
  const concepts = ideas?.key === ideasKey ? ideas.list : null;
  // What this ad costs in credits, and whether there is enough. A story is priced once its concepts are known.
  const need = story ? PRODUCT_VIDEO_CREDITS : pack ? PACK_IMAGES * IMAGE_CREDITS + (d.clip ? SINGLE_CLIP_CREDITS : 0) : ai ? (video ? SINGLE_CLIP_CREDITS : total * IMAGE_CREDITS) : 0;
  const afford = !!left?.on && left.credit >= need;
  const count = (n: number, one: string) => (n >= 100_000 ? `unlimited ${one}s` : `${n} ${n === 1 ? one : `${one}s`}`);
  const headline = d.own ?? fillLine(goal.lines[d.lang][d.line], d.subject, d.lang);

  // Where the subject is in the chosen photo, and how busy it is, so each design suits it.
  const [photoLook, setLook] = useState<{ photo: string; look: Look } | null>(null);
  useEffect(() => {
    let old = false;
    if (photo) pictureOf(photo).then((p) => !old && p && setLook({ photo, look: lookAt(p.source, p.w, p.h) })).catch(() => {});
    return () => {
      old = true;
    };
  }, [photo]);
  const seen = photoLook && photoLook.photo === photo ? photoLook.look : null;
  const facts = readFacts(d.detail);
  const build = (n: number, g = goal, line = headline) =>
    newDoc({
      layout: chooseLayouts(g.id, { price: !!facts.price, badge: !!facts.badge }, seen, 3)[n % 3], font: brand.font, main: brand.main, on: brand.on, logo: brand.logo,
      media: photo ? { blob: photo, kind: "image" } : null, focus: seen?.focus,
      name: brand.name, headline: line, detail: d.detail, cta: g.cta[d.lang],
    });

  const directions = creativeBrief(d.subject,d.detail);
  const angles = goal.id === "intro" && d.lang === "en" && d.subject.trim() && !paid
    ? angleHeadlines(d.subject,facts.note) : null;
  function variation(index: number) {
    const lines = goal.lines[d.lang];
    const line = lines[(d.line + index) % lines.length];
    const doc = build(index, goal, d.own || angles?.[index] || fillLine(line, d.subject, d.lang));
    if (angles && index && !d.own) {
      doc.texts = doc.texts.map(t => t.role === "detail" ? {...t, text:d.subject} : t);
    }
    return { ...doc, protectPack: !!photo && !paid, sequence: video && !paid && !!photo };
  }
  const previews = directed ? [] : [0,1,2].map(variation);

  async function upload(f: File | undefined) {
    if (!f) return null;
    setProblem("");
    try {
      const id = await saveBlob(await shrink(f));
      setBrand({ ...brand, photos: [id, ...brand.photos] });
      return id;
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That photo didn't open.");
      return null;
    }
  }
  const takePhoto = async (f: File | undefined) => {
    if (!f || busy) return;
    setBusy(true);
    try {
      const id = await upload(f);
      if (id) set({ photo: id });
    } finally { setBusy(false); }
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    if (busy) return;
    setOver(false);
    takePhoto([...e.dataTransfer.files].find((f) => f.type.startsWith("image/")));
  };

  async function make() {
    if (directed || busy) return;
    if (!d.subject.trim()) {
      words.current?.focus();
      return setProblem("Type the name of what you’re promoting.");
    }
    if (story) return plan();
    if (!photo && (!ai || video)) return setProblem(pack ? "Add a photo. Every ad in the set starts from it." : ai ? "Add a photo. An AI clip starts from one." : "Add a photo, or choose an AI picture.");
    if (paid && !afford) return;
    setProblem("");
    setBusy(true);
    const subject = d.subject.trim();
    try {
      let last = "";
      if (pack) await addPack({ goal: goal.id, lang: d.lang, subject: d.subject, detail: d.detail, photo: photo!, clip: d.clip });
      else {
        const brief: Brief = {
          kind: format, goal: goal.id, scene: d.scene === "own" ? "studio" : d.scene, motion: d.motion === "own" ? "reveal" : d.motion,
          subject: d.subject, business: brand.type, color: brand.main, hasPhoto: !!photo,
        };
        for (let n = 0; n < total; n++) {
          const doc = variation((variant + n) % 3);
          const item = await add({
            name: total > 1 ? `${subject} ${n + 1}` : subject,
            kind: format, size: video ? "9:16" : "4:5", status: ai ? "working" : "ready",
            doc: ai ? { ...doc, media: null } : doc,
            ...(ai && { ask: { brief, photo } }),
          });
          last = item.id;
        }
      }
      // The next ad keeps their photo, language and format, and starts with new words.
      setDraft((was) => (draft.current = { ...was, subject: "", detail: "", goal: null, line: 0, own: null, creative: undefined }));
      go(ai || pack || total > 1 ? "library" : `edit-${last}`);
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  // Asks for three concepts for a product video. Nothing is made or counted until they pick one.
  async function plan() {
    if (!photo) return setProblem("Add a photo. Every shot starts from it.");
    if (!afford) return;
    setProblem("");
    setBusy(true);
    try {
      const list = await api.concepts({ goal: goal.id, lang: d.lang, subject: d.subject, detail: d.detail, photo, clip: false });
      setIdeas({ key: ideasKey, list });
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function film(c: Concept) {
    setBusy(true);
    try {
      await addPack({ goal: goal.id, lang: d.lang, subject: d.subject, detail: d.detail, photo: photo!, clip: false, story: c });
      setIdeas(null);
      setDraft((was) => (draft.current = { ...was, subject: "", detail: "", goal: null, line: 0, own: null, creative: undefined }));
      go("library");
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "That didn't work. Please try again.");
      setBusy(false);
    }
  }

  // Opens the editor on a design of their own: just the photo, or nothing at all.
  async function open(name: string, from: string | null, line: string) {
    try {
      const item = await add({
        name, kind: "image", size: "4:5", status: "ready",
        doc: newDoc({ layout: "overlay", font: brand.font, main: brand.main, on: brand.on, logo: brand.logo, media: from ? { blob: from, kind: "image" } : null, name: brand.name, headline: line, detail: "", cta: "" }),
      });
      go(`edit-${item.id}`);
    } catch (err) {
      say(err instanceof Error ? err.message : "That didn't work. Please try again.");
    }
  }

  const formats: Option<Format>[] = [
    { id: "image", label: "Image", about: "For posts, stories and WhatsApp." },
    { id: "video", label: "Video", about: "A short clip for Reels and Shorts." },
    ...(left ? [{ id: "pack" as const, label: "Set of 3 images", about: "AI makes three different ads from one photo and writes the words." }] : []),
    ...(left ? [{ id: "story" as const, label: "Product video", about: "AI plans three ideas, then films 3 to 5 shots from your photo, with captions and your end card." }] : []),
  ];
  const looks: Option<SceneId | MotionId | "own">[] = video
    ? [{ id: "own", label: "Photo sequence", about: "Product, detail and call to action. Free." }, ...motions.map((m) => ({ id: m.id, label: m.label, about: `AI clip. ${m.about}.` }))]
    : [{ id: "own", label: "My photo as it is", about: "Free." }, ...scenes.map((s) => ({ id: s.id, label: s.label, about: `AI picture. ${s.about}.` }))];
  async function importProduct() {
    setProblem("");
    setBusy(true);
    try {
      const response = await fetch("/api/studio/brand/website", {method:"POST", headers:{"Content-Type":"application/json"},body:JSON.stringify({url:link.trim(),product:true})});
      if (!response.ok) throw Error("Couldn’t read this listing. Enter the name and upload a product photo.");
      const data = await response.json();
      const id = data.photoData?.startsWith("data:image/jpeg;base64,") ? await saveBlob(await (await fetch(data.photoData)).blob()) : null;
      if (id) setBrand({...brand, photos:[id,...brand.photos]});
      set({subject:String(data.name || "").slice(0,80), detail:"", own:null, photo:id});
      if (!id) setProblem("No usable photo found. Add the correct product image.");
      else say("Check the product and variant before saving.");
    } catch (e) { setProblem(e instanceof Error ? e.message : "Import failed."); }
    finally {setBusy(false);}
  }
  return (
    <div className="make">
      <h1 id="ask">{video ? "Photo animation" : pack ? "AI image set" : story ? "Product video" : "Static ad"}</h1>
      {!motion && <div className="wsAngles" role="group" aria-label="Creation mode">
        <button disabled={busy} aria-pressed={directed} onClick={()=>set({manual:false,photo})}>AI creative</button>
        <button disabled={busy} aria-pressed={!directed} onClick={()=>set({manual:true,photo})}>Free template editor</button>
      </div>}
      {directed ? <p className="lead">Start with a product link, a reference photo or just a brief. Edit the words and layout after generation.</p> : <p className="lead">Import a product or add a photo. You can edit text, colours and sizes before export.</p>}
      <form className="wsImport" onSubmit={e => {e.preventDefault(); void importProduct();}}>
        <input aria-label="Product URL" type="url" value={link} onChange={e=>setLink(e.target.value)} placeholder="Paste a product URL" required/>
        <button className="btn" disabled={busy}>Import product</button>
      </form>
          <form className="composer" style={directed ? {display:"block"} : undefined} data-over={over || undefined} onSubmit={(e) => { e.preventDefault(); if (!directed) make(); }}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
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
                      <button type="button" className="link" onClick={() => { close(); set({ photo: null }); }}>Make it without a photo</button>
                    </>
                  )}
                </Chip>

              ) : (
                <label className="well add"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16" /></svg>Add photo<input type="file" accept="image/*" onChange={(e) => { takePhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
              )}
              <div className="lines">
                <input ref={words} className="subject" aria-label="Product or service" aria-describedby={problem ? "problem" : undefined} value={d.subject} maxLength={80} placeholder="Product or service name" onChange={(e) => set({ subject: e.target.value })} />
                <label><span>{directed ? "Product facts or offer" : goal.detail}</span><input value={d.detail} maxLength={directed ? 300 : 40} placeholder="Optional" onChange={(e) => set({ detail: e.target.value })} /></label>
              </div>
            </div>
            </fieldset>
            {directed ? <ArtDirector d={d} photo={photo} set={set} busy={busy} setBusy={setBusy} fail={setProblem}/> : <div className="chips">
              {motion && <>
              <Chip label="Format" value={formats.find((f) => f.id === format)!.label}>
                {(close) => <Options legend="Format" list={formats} value={format} set={(v) => set({ format: v })} close={close} />}
              </Chip>
              {story ? null : pack ? (
                <Chip label="Video clip" value={d.clip ? "With a clip" : "No clip"}>
                  {(close) => <Options legend="Video clip" list={[{ id: "no", label: "No clip" }, { id: "yes", label: "With a clip", about: "Adds one AI video to the set." }]} value={d.clip ? "yes" : "no"} set={(v) => set({ clip: v === "yes" })} close={close} />}
                </Chip>
              ) : (
                <Chip label="Look" value={looks.find((l) => l.id === look)!.label}>
                  {(close) => <Options legend="Look" list={looks} value={look} set={(v) => set(video ? { motion: v as MotionId } : { scene: v as SceneId })} close={close} />}
                </Chip>
              )}
              </>}
              <Chip label="Language" value={langs.find((l) => l.id === d.lang)!.label}>
                {(close) => <Options legend="Language" list={langs} value={d.lang} set={(lang) => set({ lang, own: null })} close={close} />}
              </Chip>
              {!pack && !story && (
                <Chip label="More options" value="Headline & count">
                  {() => (
                    <>
                      {!pack && (
                        <>
                          <Options legend="Headline" list={(angles ?? goal.lines[d.lang].map(l => fillLine(l,d.subject,d.lang))).map((label,i) => ({ id: String(i), label }))}
                            value={d.own === null ? String(angles ? variant : d.line) : null}
                            set={(v) => { if (angles) { choose(Number(v)); set({own:null}); } else set({ line:Number(v), own:null }); }} />
                          <label className="field"><span>Or write your own</span><input value={d.own ?? ""} maxLength={90} onChange={(e) => set({ own: e.target.value || null })} /></label>
                        </>
                      )}
                      {!pack && !video && <Options row legend="How many" list={(["1", "2", "3"] as const).map((n) => ({ id: n, label: n }))} value={d.count} set={(count) => set({ count })} />}
                    </>
                  )}
                </Chip>
              )}
              <button className="btn main" disabled={busy || (paid && !afford)}>{busy ? (story ? "Planning…" : "Starting…") : story ? (concepts ? "New ideas" : "Show me 3 ideas") : pack ? "Make my set" : total > 1 ? `Make ${total} ${paid ? "images" : "templates"}` : video ? "Make video" : "Open in editor"}</button>
            </div>}
          </form>
          <div className="aside">
            {problem && <p role="alert" id="problem">{problem}</p>}
            {!directed && <p>
              {paid && !left ? "AI pictures and clips need an account. Log in to use them."
                : paid && !left!.on ? "AI pictures and clips aren’t available right now. Ads from your own photo still work."
                : story ? `${CREDIT_MEANING} Product videos run ${VIDEO_SECONDS.least} to ${VIDEO_SECONDS.most} seconds. You have ${count(left!.credit, "credit")} left.`
                : paid ? `Uses ${count(need, "credit")}. ${afford ? "You have" : "You don’t have enough. You have"} ${count(left!.credit, "credit")} left.`
                : "Free with your own photo."}
              {!brand.name && <> <a href="#identity">Add brand colours and logo</a></>}
            </p>}
          </div>

          {story && concepts && (
            <section className="concepts" aria-labelledby="concepts">
              <h2 id="concepts">Pick one to film</h2>
              <ul>
                {concepts.map((c, i) => {
                  const secs = videoSeconds(c.shots);
                  const credits = videoCredits(c.shots, !!c.presenter);
                  const enough = !!left && left.credit >= credits;
                  return (
                    <li key={i}>
                      <p className="title">{i + 1} · {c.title}</p>
                      <p className="hook">“{c.hook}”</p>
                      <p>{c.plot}</p>
                      {(c.voice || c.presenter) && (
                        <ul className="tags" aria-label="Sound">
                          {c.voice && <li>{c.voice === "male" ? "Male" : "Female"} voice</li>}
                          {c.music && <li>Music</li>}
                          {c.presenter && <li>AI presenter</li>}
                        </ul>
                      )}
                      <ol>{c.shots.map((s, n) => <li key={n}>{s.line ? <>{s.talk ? "Presenter: " : ""}“{s.line}”</> : s.words || "No caption"} <small>{s.line ? "" : `${s.seconds} s`}</small></li>)}</ol>
                      <p className="cost">{c.shots.length} shots · {c.voice ? "about " : ""}{secs} s with your end card · {credits} credits{c.voice ? ". Includes voice and music." : ""}</p>
                      <button type="button" className="btn main" disabled={busy || !enough} onClick={() => film(c)}>{enough ? "Film this one" : "Not enough credits left"}</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {pack && <p className="lead">{directions.map(d => d.title).join(" · ")}. For an ingredient composition, enter a confirmed ingredient in the detail field, e.g. “Ingredients: Oat”.</p>}
          {!directed && !pack && !story && <section className="gallery">
            <div className="ideas-title">
              <h2>Choose a direction</h2>
              <button type="button" className="link" onClick={() => open(d.subject || "New design", photo, d.subject || "Your headline")}>Start blank</button>
            </div>
            <div className="wsAngles">{goals.map(g => <button key={g.id} aria-pressed={goal.id === g.id} onClick={() => {
              set({goal:g.id, line:0, own:null}); choose(0);
            }}>{g.label}</button>)}</div>
            {photo && d.subject.trim() ? <ul className="ideas">{previews.map((doc,i) =>
              <li key={i}><button className="idea" aria-pressed={variant === i} onClick={() => choose(i)}>
                <span className="face"><AdCanvas doc={doc} size="4:5" label="" /></span>
                <b>{variant === i ? "Selected · " : ""}{angles && !d.own ? directions[i].title : "Layout " + (i+1)}</b>
              </button></li>)}</ul> : <p className="lead">Add a name and photo to preview three layouts with your product.</p>}
          </section>}
    </div>
  );
}
