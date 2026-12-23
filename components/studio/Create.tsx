"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { businesses } from "@/lib/samples";
import { fillLine, newDoc, readFacts } from "@/lib/studio/doc";
import { chooseLayouts } from "@/lib/studio/choose";
import { lookAt, type Look } from "@/lib/studio/look";
import { goals, langs, motions, PACK_IMAGES, scenes, type Brief, type GoalId, type Lang, type MotionId, type SceneId } from "@/lib/studio/recipes";
import { pictureOf, shrink } from "@/lib/studio/media";
import { saveBlob } from "@/lib/studio/store";
import type { Concept } from "@/lib/studio/story";
import * as api from "@/lib/studio/api";
import { Ad } from "@/components/Ad";
import { AdCanvas } from "./AdCanvas";
import { BlobImg } from "./BrandPage";
import { Chip, Options, type Option } from "./Chip";
import { go, useStudio } from "./Studio";

export function usePhotos() {
  const { brand, items } = useStudio();
  const made = items.flatMap((i) => (i.ask && i.kind === "image" && i.doc.media ? [i.doc.media.blob] : []));
  return [...new Set([...brand.photos, ...made])];
}

// story: a product video of several AI shots, planned first as three concepts to choose from.
type Format = "image" | "video" | "pack" | "story";
export type Draft = {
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
const blank: Draft = { subject: "", detail: "", goal: null, format: null, scene: "own", motion: "own", clip: false, lang: "en", line: 0, own: null, count: "1" };

// Until there is a photo to show, each idea is illustrated by a made-up business: which one, and which of its ads.
const examples: Record<GoalId, [number, number]> = { intro: [0, 0], offer: [3, 1], new: [1, 1], festive: [2, 2], visit: [4, 0] };

export function Create() {
  const { brand, setBrand, items, add, addPack, left, say, draft } = useStudio();
  const photos = usePhotos();
  const [editing, setEditing] = useState(false);
  const [d, setDraft] = useState<Draft>(draft.current ?? blank);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const words = useRef<HTMLInputElement>(null);
  const set = (change: Partial<Draft>) => {
    setProblem("");
    setDraft((was) => ({ ...was, ...change }));
  };
  useEffect(() => {
    draft.current = d;
  }, [d, draft]);

  const goal = goals.find((g) => g.id === (d.goal ?? "intro"))!;
  // AI pictures and clips come out of the account's allowance.
  const covers = (clip: boolean) => !!left?.on && left.image >= PACK_IMAGES && (!clip || left.clip >= 1);
  // Nothing that costs money is chosen for them.
  const format = (d.format === "pack" || d.format === "story") && !left ? "image" : (d.format ?? (covers(false) ? "pack" : "image"));
  const pack = format === "pack";
  const story = format === "story";
  const video = format === "video";
  const covered = covers(d.clip);
  const look = video ? d.motion : d.scene;
  const ai = story || (!pack && look !== "own");
  const photo = d.photo === undefined ? (photos[0] ?? null) : d.photo;
  const total = video || pack || story ? 1 : Number(d.count);
  const paid = pack || ai;
  // The concepts for a product video, once asked for. They are for this photo and these words only.
  const [ideas, setIdeas] = useState<{ key: string; list: Concept[] } | null>(null);
  const ideasKey = JSON.stringify([photo, d.subject.trim(), d.detail, goal.id, d.lang]);
  const concepts = ideas?.key === ideasKey ? ideas.list : null;
  // What this ad takes from the allowance, and whether there is enough.
  const need = story ? { image: 0, clip: 3 } : pack ? { image: PACK_IMAGES, clip: d.clip ? 1 : 0 } : ai ? { image: video ? 0 : total, clip: video ? 1 : 0 } : { image: 0, clip: 0 };
  const afford = !!left?.on && left.image >= need.image && left.clip >= need.clip;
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

  // The gallery shows their own words and photo as soon as there are any. It may lag behind quick typing.
  const shown = useDeferredValue(d);
  const previews = useMemo(
    () => goals.map((g, i) => build(i, g, g === goal ? headline : fillLine(g.lines[shown.lang][0], shown.subject, shown.lang))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shown, brand, photo, seen],
  );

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
    const id = await upload(f);
    if (id) set({ photo: id });
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    takePhoto([...e.dataTransfer.files].find((f) => f.type.startsWith("image/")));
  };

  async function make() {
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
          const doc = build(n);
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
      setDraft((was) => (draft.current = { ...was, subject: "", detail: "", goal: null, line: 0, own: null }));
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
      setDraft((was) => (draft.current = { ...was, subject: "", detail: "", goal: null, line: 0, own: null }));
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
    ? [{ id: "own", label: "Gentle movement", about: "Your photo zooms slowly. Free." }, ...motions.map((m) => ({ id: m.id, label: m.label, about: `AI clip. ${m.about}.` }))]
    : [{ id: "own", label: "My photo as it is", about: "Free." }, ...scenes.map((s) => ({ id: s.id, label: s.label, about: `AI picture. ${s.about}.` }))];
  const recent = items.filter((i) => i.status === "ready").slice(0, 11);

  return (
    <div className="make">
      <h1 id="ask">{editing ? "Edit an ad" : "Create an ad"}</h1>
      <div className="switch" role="group" aria-label="Create or edit">
        <button type="button" aria-pressed={!editing} onClick={() => setEditing(false)}>Create</button>
        <button type="button" aria-pressed={editing} onClick={() => setEditing(true)}>Edit</button>
      </div>

      {editing ? (
        <section aria-labelledby="ask">
          <ul className="ideas">
            <li>
              <label className="idea add-idea">
                <span className="face"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
                <b>Start from a photo</b>
                <input type="file" accept="image/*" onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  const id = await upload(f);
                  if (id) open("My photo", id, "Your headline");
                }} />
              </label>
            </li>
            {recent.map((i) => (
              <li key={i.id}><a className="idea" href={`#edit-${i.id}`}><span className="face"><AdCanvas doc={i.doc} size="4:5" label="" /></span><b>{i.name}</b></a></li>
            ))}
          </ul>
          {problem && <p role="alert">{problem}</p>}
          {!recent.length && <p className="aside">Ads you make will show here, ready to change.</p>}
        </section>
      ) : (
        <>
          <form className="composer" data-over={over || undefined} onSubmit={(e) => { e.preventDefault(); make(); }}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            {d.goal && (
              <div className="picked">
                <p>Idea: <b>{goal.label}</b></p>
                <button type="button" className="icon" aria-label={`Remove idea: ${goal.label}`} onClick={() => { set({ goal: null, line: 0, own: null }); words.current?.focus(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
              </div>
            )}
            <div className="say">
              {photo ? (
                <Chip label="Photo" value="Change" face={<BlobImg id={photo} alt="" />}>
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
              ) : photos.length ? (
                <button type="button" className="well add" onClick={() => set({ photo: undefined })}>Use a photo</button>
              ) : (
                <label className="well add">Add photo<input type="file" accept="image/*" onChange={(e) => { takePhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
              )}
              <div className="lines">
                <input ref={words} className="subject" aria-label="Product or service" aria-describedby={problem ? "problem" : undefined} value={d.subject} maxLength={60} placeholder="Tan leather handbag" onChange={(e) => set({ subject: e.target.value })} />
                <label><span>{goal.detail}</span><input value={d.detail} maxLength={40} placeholder="Optional" onChange={(e) => set({ detail: e.target.value })} /></label>
              </div>
            </div>
            <div className="chips">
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
              <Chip label="Language" value={langs.find((l) => l.id === d.lang)!.label}>
                {(close) => <Options legend="Language" list={langs} value={d.lang} set={(lang) => set({ lang, own: null })} close={close} />}
              </Chip>
              {!pack && !story && (
                <Chip label="More options" value="More">
                  {() => (
                    <>
                      {!pack && (
                        <>
                          <Options legend="Headline" list={goal.lines[d.lang].map((l, i) => ({ id: String(i), label: fillLine(l, d.subject, d.lang) }))} value={d.own === null ? String(d.line) : null} set={(v) => set({ line: Number(v), own: null })} />
                          <label className="field"><span>Or write your own</span><input value={d.own ?? ""} maxLength={90} onChange={(e) => set({ own: e.target.value || null })} /></label>
                        </>
                      )}
                      {!pack && !video && <Options row legend="How many" list={(["1", "2", "3"] as const).map((n) => ({ id: n, label: n }))} value={d.count} set={(count) => set({ count })} />}
                    </>
                  )}
                </Chip>
              )}
              <button className="btn main" disabled={busy || (paid && !afford)}>{busy ? (story ? "Planning…" : "Starting…") : story ? (concepts ? "New ideas" : "Show me 3 ideas") : pack ? "Make my set" : total > 1 ? `Make ${total} images` : video ? "Make video" : "Make image"}</button>
            </div>
          </form>
          <div className="aside">
            {problem && <p role="alert" id="problem">{problem}</p>}
            <p>
              {paid && !left ? "AI pictures and clips need an account. Log in to use them."
                : paid && !left!.on ? "AI pictures and clips aren’t available right now. Ads from your own photo still work."
                : story ? `Planning is free. Each shot uses 1 AI clip, so a video uses 3 to 5. You have ${count(left!.clip, "clip")} left.`
                : paid ? `Uses ${[need.image && count(need.image, "AI image"), need.clip && count(need.clip, "AI clip")].filter(Boolean).join(" and ")}. ${afford ? "You have" : "You don’t have enough left. You have"} ${count(left!.image, "image")} and ${count(left!.clip, "clip")} left.`
                : "Free. You can change everything afterwards, and every size is included."}
              {!brand.name && <> <a href="#brand">Add your logo and colours</a> to make ads look like yours.</>}
            </p>
          </div>

          {story && concepts && (
            <section className="concepts" aria-labelledby="concepts">
              <h2 id="concepts">Pick one to film</h2>
              <ul>
                {concepts.map((c, i) => {
                  const secs = c.shots.reduce((t, s) => t + s.seconds, 0);
                  const enough = !!left && left.clip >= c.shots.length;
                  return (
                    <li key={i}>
                      <p className="title">{i + 1} · {c.title}</p>
                      <p className="hook">“{c.hook}”</p>
                      <p>{c.plot}</p>
                      {(c.voice || c.presenter) && (
                        <ul className="tags" aria-label="Sound">
                          {c.voice && <li>{c.voice === "male" ? "Male" : "Female"} voice</li>}
                          {c.music && <li>Music</li>}
                          {c.presenter && <li>AI presenter, labelled</li>}
                        </ul>
                      )}
                      <ol>{c.shots.map((s, n) => <li key={n}>{s.line ? <>{s.talk ? "Presenter: " : ""}“{s.line}”</> : s.words || "No caption"} <small>{s.line ? "" : `${s.seconds} s`}</small></li>)}</ol>
                      <p className="cost">{c.shots.length} shots · {c.voice ? "about " : ""}{secs} s · uses {c.shots.length} AI clips, plus your end card{c.voice ? ". Voice and music are free." : ""}</p>
                      <button type="button" className="btn main" disabled={busy || !enough} onClick={() => film(c)}>{enough ? "Film this one" : "Not enough clips left"}</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="gallery" aria-labelledby="ideas">
            <h2 id="ideas">Start from an idea</h2>
            <ul className="ideas">
              {goals.map((g, i) => {
                const [b, n] = examples[g.id];
                return (
                  <li key={g.id}>
                    <button type="button" className="idea" aria-pressed={d.goal === g.id} onClick={() => {
                      set({ goal: g.id, line: 0, own: null });
                      scrollTo({ top: 0 });
                      words.current?.focus({ preventScroll: true });
                    }}>
                      <span className="face" aria-hidden="true">{photo ? <AdCanvas doc={previews[i]} size="4:5" label="" /> : <Ad business={businesses[b]} goal={n} size="4:5" />}</span>
                      <b>{g.label}</b>
                    </button>
                  </li>
                );
              })}
              <li>
                <button type="button" className="idea" aria-pressed={story || (video && d.motion !== "own")} onClick={() => {
                  set(left ? { format: "story" } : { format: "video", motion: d.motion === "own" ? motions[0].id : d.motion });
                  scrollTo({ top: 0 });
                  words.current?.focus({ preventScroll: true });
                }}>
                  <span className="face play" aria-hidden="true">{photo ? <AdCanvas doc={previews[0]} size="4:5" label="" /> : <Ad business={businesses[3]} goal={0} size="4:5" />}</span>
                  <b>Product video</b>
                </button>
              </li>
              <li>
                <button type="button" className="idea add-idea" onClick={() => open("New design", photo, "Your headline")}>
                  <span className="face"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
                  <b>Start blank</b>
                </button>
              </li>
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
