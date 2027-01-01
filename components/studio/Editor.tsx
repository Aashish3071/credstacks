"use client";

import { LogoControl } from "./LogoControl";
import { useEffect, useRef, useState, type PointerEvent as Press } from "react";
import { asEndCard, captionAt, centred, hasSound, cropOf, endsWithCard, fontCss, fonts, heightOf, layouts, readableOn, roleNames, imageSizes, sizes, still, type Box, type Crop, type Doc, type Nudge, type Plan, type Size, type Text } from "@/lib/studio/doc";
import { ModelTools } from "./ModelTools";
import { Refine } from "./Refine";
import { reviewDesign } from "@/lib/studio/review";
import { draw, END_SECONDS, loadFonts, MOTION_SECONDS, type Assets } from "@/lib/studio/draw";
import { drawEnding, mixSound, shrink, stillAssets, timeline } from "@/lib/studio/media";
import { getBlob, newId, saveBlob, type Item } from "@/lib/studio/store";
import { BlobImg } from "./BrandPage";
import { usePhotos } from "./Create";
import { Download } from "./Download";
import { go, useStudio } from "./Studio";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

// Browsers only let sound start from a tap, so the player's sound is switched on in the Play button's own handler.
let speaker: AudioContext | null = null;
function wakeSpeaker() {
  try {
    speaker ??= new AudioContext();
    if (speaker.state === "suspended") void speaker.resume();
  } catch {
    speaker = null;
  }
}
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function Editor({ item }: { item: Item }) {
  const { patch, add, brand, say } = useStudio();
  const photos = usePhotos();
  const [doc, setDoc] = useState<Doc>(item.doc);
  const [past, setPast] = useState<Doc[]>([]);
  const [next, setNext] = useState<Doc[]>([]);
  const [size, setSizeState] = useState<Size>(item.size);
  const [picked, setPicked] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [guide, setGuide] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [assets, setAssets] = useState<Assets | null>(null);
  const [width, setWidth] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [looks, setLooks] = useState(false);
  // Shows a video's end card instead of its first frame, to check its words.
  const [seeEnd, setSeeEnd] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const latest = useRef(doc);
  latest.current = doc;
  // Quick changes to the same thing, such as typing a word, are undone together.
  const group = useRef<{ key: string; at: number }>({ key: "", at: 0 });

  const change = (make: (d: Doc) => Doc, key = "") => {
    const now = Date.now();
    const same = key && group.current.key === key && now - group.current.at < 1200;
    group.current = { key, at: now };
    const before = latest.current;
    if (!same) setPast((p) => [...p.slice(-59), before]);
    setNext([]);
    setDoc(make);
  };
  const step = (from: Doc[], setFrom: typeof setPast, setTo: typeof setPast) => {
    if (!from.length) return;
    group.current = { key: "", at: 0 };
    const before = latest.current;
    setTo((t) => [...t, before]);
    setDoc(from[from.length - 1]);
    setFrom(from.slice(0, -1));
    setTyping(false);
  };
  const undo = () => step(past, setPast, setNext);
  const redo = () => step(next, setNext, setPast);

  // Saves by itself, shortly after each change and again on leaving.
  const saved = useRef(item.doc);
  useEffect(() => {
    if (doc === saved.current) return;
    const save = () => {
      if (saved.current === doc) return;
      saved.current = doc;
      patch(item.id, { doc }).catch((err) => say(err.message));
    };
    const t = setTimeout(save, 500);
    addEventListener("pagehide", save);
    return () => {
      clearTimeout(t);
      removeEventListener("pagehide", save);
    };
  }, [doc, item.id, patch, say]);
  useEffect(() => () => {
    if (saved.current !== latest.current) patch(item.id, { doc: latest.current });
  }, [item.id, patch]);

  useEffect(() => {
    const seen = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    seen.observe(stage.current!);
    return () => seen.disconnect();
  }, []);

  const insertIds = doc.shots?.map(s => s.blob).join(",");
  const mediaId = doc.media?.kind === "video" ? doc.media.poster : doc.media?.blob;
  useEffect(() => {
    let old = false;
    Promise.all([stillAssets(latest.current), loadFonts()]).then(([a]) => !old && setAssets(a));
    return () => {
      old = true;
    };
  }, [mediaId, doc.logo, insertIds]);

  const clipId = doc.media?.kind === "video" ? doc.media.blob : null;
  // A product video's shots, played one after another. A single clip is a list of one.
  const shots = doc.media?.kind === "video" && doc.shots?.length ? doc.shots : null;
  const clipList = (shots ? shots.map((s) => s.blob ?? "") : clipId ? [clipId] : []).join(",");
  const [clipUrls, setClipUrls] = useState<string[]>([]);
  useEffect(() => {
    const ids = clipList ? clipList.split(",") : [];
    let made: string[] = [];
    let gone = false;
    Promise.all(ids.map((id) => getBlob(id))).then((blobs) => {
      if (gone) return;
      made = blobs.map((b) => (b ? URL.createObjectURL(b) : ""));
      setClipUrls(made);
      if (clip.current && made[0]) clip.current.src = made[0];
    });
    return () => {
      gone = true;
      made.forEach((u) => u && URL.revokeObjectURL(u));
    };
  }, [clipList]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !assets || !width) return;
    const w = Math.round(width * Math.min(3, devicePixelRatio || 1));
    c.width = w;
    c.height = Math.round((w * heightOf(size)) / 100);
    const pen = c.getContext("2d")!;
    const ending = endsWithCard(doc);
    if (!playing) {
      if (ending && seeEnd) draw(pen, w, asEndCard(doc), size, assets);
      // A product video's design words wait for its end card, so its first frame shows the first caption.
      else if (shots) draw(pen, w, doc, size, assets, { caption: captionAt(shots[0], undefined) });
      setPlan((ending && seeEnd) || shots ? null : draw(pen, w, doc, size, assets, { hide: typing ? (picked ?? undefined) : undefined }));
      return;
    }
    // A product video with its own voice or music plays to its own clock: the sound's.
    if (shots && hasSound(doc) && clip.current) {
      const v = clip.current;
      const plan = timeline(doc);
      let dead = false;
      let frame = 0;
      let at = -1;
      let node: AudioBufferSourceNode | null = null;
      let began = performance.now() / 1000;
      const now = () => (node && speaker ? speaker.currentTime : performance.now() / 1000) - began;
      const tick = () => {
        const t = now();
        if (t >= plan.total) return setPlaying(false);
        if (t < plan.shots) {
          const n = Math.max(0, plan.parts.findIndex((p) => t < p.start + p.seconds));
          if (n !== at) {
            at = n;
            v.muted = true;
            if (assets.inserts?.[n]) v.pause();
            else if (clipUrls[n]) {
              v.src = clipUrls[n];
              v.currentTime = 0;
              v.play().catch(() => {});
            }
          }
          const media = v.readyState >= 2 ? { source: v, w: v.videoWidth, h: v.videoHeight } : assets.media;
          const own = t - plan.parts[n].start;
          draw(pen, w, doc, size, { ...assets, media }, { index: n, time: own, caption: captionAt(shots[n], own) });
        } else {
          const media = v.readyState >= 2 ? { source: v, w: v.videoWidth, h: v.videoHeight } : assets.media;
          const lastShot = shots[shots.length - 1];
          drawEnding(pen, w, doc, size, { ...assets, media }, assets, t - plan.shots, captionAt(lastShot, lastShot.seconds));
        }
        frame = requestAnimationFrame(tick);
      };
      mixSound(doc).then((mix) => {
        if (dead) return;
        if (speaker) {
          node = new AudioBufferSourceNode(speaker, { buffer: mix });
          node.connect(speaker.destination);
          node.start();
          began = speaker.currentTime;
        } else began = performance.now() / 1000;
        frame = requestAnimationFrame(tick);
      }, () => {
        if (dead) return;
        if (doc.productOverlay) {
          say("Check the narration. A voice track is missing, silent or too long.");
          return setPlaying(false);
        }
        say("The sound for this video couldn't be loaded. It plays without it.");
        began = performance.now() / 1000;
        frame = requestAnimationFrame(tick);
      });
      return () => {
        dead = true;
        cancelAnimationFrame(frame);
        try {
          node?.stop();
        } catch {}
        v.pause();
        if (clipUrls[0]) v.src = clipUrls[0];
      };
    }
    const v = clipId ? clip.current : null;
    let frame = 0;
    let began = 0;
    let at = 0;
    // When the last clip ends, its last frame fades into the end card.
    let ended = 0;
    const stop = () => setPlaying(false);
    const play = () =>
      v!.play().catch(() => {
        say("This browser couldn't play the clip.");
        stop();
      });
    const close = () => {
      if (at < clipUrls.length - 1 && clipUrls[at + 1]) {
        v!.src = clipUrls[++at];
        play();
      } else if (ending) ended = performance.now();
      else stop();
    };
    if (v) {
      if (clipUrls[0] && at === 0 && !v.src.endsWith(clipUrls[0])) v.src = clipUrls[0];
      v.currentTime = 0;
      v.addEventListener("ended", close);
      play();
    }
    const tick = (now: number) => {
      began ||= now;
      const time = v ? v.currentTime : (now - began) / 1000;
      const media = v && v.readyState >= 2 ? { source: v, w: v.videoWidth, h: v.videoHeight } : assets.media;
      if (ended) {
        const t = (now - ended) / 1000;
        if (t > END_SECONDS) return stop();
        drawEnding(pen, w, doc, size, { ...assets, media }, assets, t, shots?.at(-1)?.words);
        frame = requestAnimationFrame(tick);
        return;
      }
      draw(pen, w, doc, size, { ...assets, media }, { time, zoom: !v, caption: shots?.[at]?.words });
      if (!v && time > MOTION_SECONDS) return stop();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      v?.removeEventListener("ended", close);
      v?.pause();
      if (v && clipUrls[0]) v.src = clipUrls[0];
    };
  }, [doc, size, assets, width, playing, typing, picked, clipId, say, seeEnd, shots, clipUrls]);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const at = e.target as HTMLElement;
      if (at.matches("input:not([type=color]), textarea, select") || document.querySelector("dialog[open]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        (e.shiftKey ? redo : undo)();
      }
      if (e.key === "Escape") setPicked(null);
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  });

  const text = doc.texts.find((t) => t.id === picked);
  const pick = (id: string | null) => {
    setPlaying(false);
    setTyping(false);
    setPicked(id);
  };
  const setText = (id: string, to: Partial<Text>, key?: string) => change((d) => ({ ...d, texts: d.texts.map((t) => (t.id === id ? { ...t, ...to } : t)) }), key);
  const nudgeOf = (d: Doc, id: string) => d.nudge[size]?.[id] ?? still;
  const setNudge = (id: string, to: (n: Nudge) => Nudge) => (d: Doc): Doc => ({ ...d, nudge: { ...d.nudge, [size]: { ...d.nudge[size], [id]: to(nudgeOf(d, id)) } } });
  // Starts from the crop in use, which keeps the subject in view until the person moves the photo.
  const cropNow = (d: Doc) => d.crop[size] ?? (plan && assets?.media ? cropOf(plan.photo, assets.media.w / assets.media.h, undefined, d.focus, plan.aim) : centred);
  const setCrop = (to: (c: Crop) => Crop) => (d: Doc): Doc => ({ ...d, crop: { ...d.crop, [size]: to(cropNow(d)) } });
  const setSize = (s: Size) => {
    pick(null);
    setSizeState(s);
    patch(item.id, { size: s });
  };
  const removeText = (id: string) => {
    const t = doc.texts.find((x) => x.id === id)!;
    change((d) => (t.role === "extra" ? { ...d, texts: d.texts.filter((x) => x.id !== id) } : { ...d, texts: d.texts.map((x) => (x.id === id ? { ...x, text: "" } : x)) }));
    pick(null);
  };

  // Follows a finger or mouse until it lifts. Moves under 4 px count as a tap.
  function track(e: Press, onMove: (dx: number, dy: number) => void, onTap?: () => void) {
    if (e.button) return;
    const { clientX, clientY, pointerId } = e;
    const unit = width / 100;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - clientX;
      const dy = ev.clientY - clientY;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        change((d) => d);
      }
      onMove(dx / unit, dy / unit);
    };
    const end = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      setGuide(false);
      if (!moved && ev.type === "pointerup") onTap?.();
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  }

  function dragBox(e: Press, b: Box) {
    e.stopPropagation();
    const was = picked === b.id;
    const from = nudgeOf(doc, b.id);
    track(
      e,
      (dx, dy) => {
        setPicked(b.id);
        let x = clamp(dx, -b.x - b.w + 6, 94 - b.x);
        const y = clamp(dy, -b.y - b.h + 6, heightOf(size) - 6 - b.y);
        const off = b.x + b.w / 2 + x - 50;
        const snap = Math.abs(off) < 1.2;
        if (snap) x -= off;
        setGuide(snap);
        setDoc(setNudge(b.id, (n) => ({ ...n, dx: from.dx + x, dy: from.dy + y })));
      },
      () => {
        pick(b.id);
        if (was && b.id !== "logo") setTyping(true);
      },
    );
  }
  function resizeBox(e: Press, b: Box) {
    e.stopPropagation();
    e.preventDefault();
    const from = nudgeOf(doc, b.id).scale;
    track(e, (dx) => setDoc(setNudge(b.id, (n) => ({ ...n, scale: clamp(from * (1 + dx / Math.max(b.w, 12)), 0.5, 3) }))));
  }
  function dragPhoto(e: Press) {
    if (picked !== "photo") return track(e, () => {}, () => pick("photo"));
    const pic = assets?.media;
    if (!plan || !pic) return;
    const { w, h } = plan.photo;
    const from = cropOf(plan.photo, pic.w / pic.h, doc.crop[size], doc.focus, plan.aim);
    const fit = Math.max(w / pic.w, h / pic.h) * from.zoom;
    const spare = { x: pic.w * fit - w, y: pic.h * fit - h };
    track(e, (dx, dy) =>
      setDoc(setCrop((c) => ({
        ...c,
        x: spare.x > 0.5 ? clamp(from.x - (dx / spare.x) * 100, 0, 100) : from.x,
        y: spare.y > 0.5 ? clamp(from.y - (dy / spare.y) * 100, 0, 100) : from.y,
      }))),
    );
  }

  async function replacePhoto(source: File | string | undefined) {
    if (!source) return;
    try {
      const blob = typeof source === "string" ? source : await saveBlob(await shrink(source));
      change((d) => ({ ...d, media: { blob, kind: "image" }, art:d.art && {...d.art,regions:undefined,guard:false,protect:[],logoPlate:undefined}, crop: {} }));
    } catch (err) {
      say(err instanceof Error ? err.message : "That photo didn't open.");
    }
  }
  async function toVideo() {
    const made = await add({ name: `${item.name} video`, kind: "video", status: "ready", doc: latest.current, size: "9:16" });
    say("Made a video copy with gentle movement. The image is still in My ads.");
    go(`edit-${made.id}`);
  }

  const boxes = plan && !playing ? [...plan.boxes, ...(plan.logo ? [plan.logo] : [])] : [];
  const unit = width / 100;
  const place = (b: { x: number; y: number; w: number; h: number }) => ({ left: b.x * unit, top: b.y * unit, width: b.w * unit, height: b.h * unit });
  const pickedBox = boxes.find((b) => b.id === picked);
  const colorsNow = [doc.main, doc.on, "#ffffff", "#161616"].filter((c, i, all) => all.indexOf(c) === i);
  const video = item.kind === "video";

  return (
    <div className="editor">
      <div className="edit-bar">
        <a href="#library" className="icon" aria-label="Back to my ads"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></a>
        <input aria-label="Name" defaultValue={item.name} maxLength={60} onBlur={(e) => {
          const name = e.target.value.trim();
          if (name) patch(item.id, { name });
          else e.target.value = item.name;
        }} />
        <div>
          <button type="button" className="icon" aria-label="Undo" disabled={!past.length} onClick={undo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12" transform="translate(0 -3)" /></svg></button>
          <button type="button" className="icon" aria-label="Redo" disabled={!next.length} onClick={redo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12" transform="matrix(-1 0 0 1 24 -3)" /></svg></button>
          <button type="button" className="btn main" onClick={() => { pick(null); setSaving(true); }}>Download</button>
        </div>
      </div>

      <div className="desk" onPointerDown={(e) => e.target === e.currentTarget && pick(null)}>
        <div className="pills" style={{flexWrap:"wrap",justifyContent:"center"}} role="group" aria-label="Size">
          {(item.kind==="image" && item.ask?.brief.complete ? imageSizes : sizes).map((s) => <button key={s.id} type="button" aria-pressed={size === s.id} onClick={() => setSize(s.id)}>{s.label} <span className="wsRatio">{s.id}</span></button>)}
        </div>
        {item.ask?.brief.complete && size!==item.ask.brief.complete.size && !doc.crop[size] &&
          <small>Fit preview · Use AI resize for an edge-to-edge layout.</small>}
        <div className="artboard" ref={stage} data-size={size} style={{ aspectRatio: `100 / ${heightOf(size)}` }}>
          <canvas ref={canvas} aria-hidden="true" />
          {clipId && <video ref={clip} muted playsInline preload="auto" />}
          {plan && !playing && (
            <button type="button" className="hit photo" aria-label="Photo. Select to replace, zoom or move it." aria-pressed={picked === "photo"} style={place(plan.photo)}
              onPointerDown={dragPhoto}
              onClick={(e) => e.detail === 0 && pick("photo")}
              onKeyDown={(e) => {
                const by = arrows[e.key];
                if (!by || picked !== "photo") return;
                e.preventDefault();
                change(setCrop((c) => ({ ...c, x: clamp(c.x + by[0] * 3, 0, 100), y: clamp(c.y + by[1] * 3, 0, 100) })), "crop");
              }} />
          )}
          {boxes.map((b) => {
            const t = doc.texts.find((x) => x.id === b.id);
            return (
              <button key={b.id} type="button" className="hit" style={place(b)} aria-pressed={picked === b.id} aria-label={t ? `${roleNames[t.role]}: ${t.text}` : "Logo"}
                onPointerDown={(e) => dragBox(e, b)}
                onClick={(e) => {
                  if (e.detail !== 0) return;
                  if (picked === b.id && t) setTyping(true);
                  else pick(b.id);
                }}
                onKeyDown={(e) => {
                  const by = arrows[e.key];
                  if (by) {
                    e.preventDefault();
                    change(setNudge(b.id, (n) => ({ ...n, dx: n.dx + by[0], dy: n.dy + by[1] })), `move-${b.id}`);
                  }
                  if ((e.key === "Delete" || e.key === "Backspace") && t) removeText(b.id);
                }} />
            );
          })}
          {pickedBox && !typing && (
            <i className="corner" style={{ left: (pickedBox.x + pickedBox.w) * unit, top: (pickedBox.y + pickedBox.h) * unit }} onPointerDown={(e) => resizeBox(e, pickedBox)} />
          )}
          {typing && text && pickedBox && (
            <textarea autoFocus aria-label={roleNames[text.role]} value={text.text} maxLength={120} spellCheck={false}
              rows={pickedBox.lines.length}
              onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
              onBlur={() => setTyping(false)}
              onKeyDown={(e) => (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) && (e.preventDefault(), e.currentTarget.blur())}
              onChange={(e) => setText(text.id, { text: e.target.value }, `type-${text.id}`)}
              style={{
                font: fontCss(pickedBox.font, pickedBox.weight, pickedBox.px * unit),
                lineHeight: `${pickedBox.px * pickedBox.lead * unit}px`,
                color: pickedBox.color,
                background: pickedBox.pill,
                textAlign: pickedBox.pill ? "center" : pickedBox.align,
                left: (pickedBox.x - 1) * unit,
                top: pickedBox.y * unit,
                width: (pickedBox.w + 4) * unit,
                height: pickedBox.h * unit,
                paddingLeft: unit,
                paddingTop: pickedBox.pill ? ((pickedBox.h - pickedBox.px * pickedBox.lead) / 2) * unit : 0,
              }} />
          )}
          {guide && <i className="guide" />}
        </div>
        {plan && !playing && plan.warnings.length > 0 && <ul className="warnings" role="status">{plan.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
        {video && (
          <div className="line">
            <button type="button" className="btn" onClick={() => { if (!playing) { pick(null); wakeSpeaker(); } setSeeEnd(false); setPlaying(!playing); }}>{playing ? "Stop" : "Play"}</button>
            {endsWithCard(doc) && !playing && <button type="button" className="btn" aria-pressed={seeEnd} onClick={() => { pick(null); setSeeEnd(!seeEnd); }}>{seeEnd ? "Show the start" : "Show the end card"}</button>}
          </div>
        )}
      </div>

      <div className="panel-side">
        {picked === "photo" ? (
          <>
            <Head title="Photo" onDone={() => pick(null)} />
            {item.ask?.brief.complete && <button type="button" className="btn" onClick={()=>change(d=>{
              const crop={...d.crop};
              delete crop[size];
              return {...d,layout:"overlay",crop};
            })}>Fit full artwork</button>}
            <p>Drag the photo to move it inside the ad.</p>
            <label className="field"><span>Zoom</span>
              <input type="range" min="1" max="3" step="0.02" value={cropNow(doc).zoom} onChange={(e) => { const zoom = +e.target.value; change(setCrop((c) => ({ ...c, zoom })), "zoom"); }} />
            </label>
            <div className="field"><span>Replace with</span>
              <ul className="strip">
                <li><label className="add">Add photo<input type="file" accept="image/*" onChange={(e) => { replacePhoto(e.target.files?.[0]); e.target.value = ""; }} /></label></li>
                {photos.map((id, i) => <li key={id}><button type="button" aria-pressed={doc.media?.blob === id} aria-label={`Photo ${i + 1}`} onClick={() => replacePhoto(id)}><BlobImg id={id} alt="" /></button></li>)}
              </ul>
              {clipId && <small>This swaps the clip for a still photo with gentle movement. Undo brings the clip back.</small>}
            </div>
          </>
        ) : text ? (
          <>
            <Head title={roleNames[text.role]} onDone={() => pick(null)} />
            <label className="field"><span>Words</span>
              <textarea rows={2} maxLength={120} value={text.text} onChange={(e) => setText(text.id, { text: e.target.value }, `type-${text.id}`)} />
            </label>
            <Scale value={nudgeOf(doc, text.id).scale} set={(scale) => change(setNudge(text.id, (n) => ({ ...n, scale })), `size-${text.id}`)} />
            <div className="field"><span>Style</span>
              <div className="pills">{fonts.map((f) => <button key={f.id} type="button" aria-pressed={(text.font ?? (text.role === "headline" ? doc.font : "sans")) === f.id} style={{ fontFamily: f.family }} onClick={() => setText(text.id, { font: f.id })}>{f.label}</button>)}</div>
            </div>
            {text.role !== "cta" && (
              <div className="field"><span>Line up</span>
                <div className="pills">{(["left", "center", "right"] as const).map((a) => <button key={a} type="button" aria-pressed={(text.align ?? "left") === a} onClick={() => setText(text.id, { align: a })}>{{ left: "Left", center: "Centre", right: "Right" }[a]}</button>)}</div>
              </div>
            )}
            <div className="field"><span>Colour</span>
              <div className="dots-row">
                {colorsNow.map((c) => <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={pickedBox?.color === c} style={{ background: c }} onClick={() => setText(text.id, { color: c })} />)}
                <label className="swatch"><input type="color" value={pickedBox?.color ?? "#ffffff"} onChange={(e) => setText(text.id, { color: e.target.value }, `color-${text.id}`)} />Other</label>
              </div>
            </div>
            <div className="line">
              <button type="button" className="btn" onClick={() => change(setNudge(text.id, () => still))}>Reset position</button>
              <button type="button" className="btn" onClick={() => removeText(text.id)}>Remove</button>
            </div>
          </>
        ) : picked === "logo" ? (
          <>
            <Head title="Logo" onDone={() => pick(null)} />
            <Scale value={nudgeOf(doc, "logo").scale} set={(scale) => change(setNudge("logo", (n) => ({ ...n, scale })), "size-logo")} />
            <div className="line">
              <button type="button" className="btn" onClick={() => change(setNudge("logo", () => still))}>Reset position</button>
              <button type="button" className="btn" onClick={() => { change((d) => ({ ...d, logo: null })); pick(null); }}>Remove logo</button>
            </div>
          </>
        ) : (
          <>
            {!video && item.ask?.brief.complete ? <ModelTools key={item.id+size} item={item} doc={doc} size={size} assets={assets}/> : !video && <Refine key={item.id} item={item} doc={doc} size={size} assets={assets}/> }
            <p>{item.ask?.brief.complete ? item.ask.brief.complete.exactLogo ? "Drag your original logo to move it. Use AI to change the printed copy." : "Original text and logo are part of the image. Use Words to add new layers." : "Tap anything on the ad to change it. Drag it to move it."}</p>
            <div className="switch" role="group" aria-label="What to change">
              <button type="button" aria-pressed={!looks} onClick={() => setLooks(false)}>Words</button>
              <button type="button" aria-pressed={looks} onClick={() => setLooks(true)}>Look</button>
            </div>
            {looks ? <>
            {video && doc.media?.kind === "image" && !doc.shots && <label>
              <input type="checkbox" checked={!!doc.sequence} onChange={e => { const sequence = e.target.checked; change(d => ({...d,sequence})); }} /> Three-part photo sequence
            </label>}
            <div className="field"><span>Layout</span>
              <div className="pills">{layouts.map((l) => <button key={l.id} type="button" aria-pressed={doc.layout === l.id} onClick={() => change((d) => ({ ...d, layout: l.id, nudge: {} }))}>{l.label}</button>)}</div>
            </div>
            {video && (
              <div className="field"><span>End card</span>
                <div className="pills">
                  <button type="button" aria-pressed={doc.ending !== false} onClick={() => change((d) => ({ ...d, ending: true }))}>On</button>
                  <button type="button" aria-pressed={doc.ending === false} onClick={() => { setSeeEnd(false); change((d) => ({ ...d, ending: false })); }}>Off</button>
                </div>
                <small>The video closes on your colours with the photo, headline, price and button. Change the words and they change there too.</small>
              </div>
            )}
            {doc.art?.integrated && doc.layout==="overlay" && item.kind==="image" && <>
              {doc.art.regions && <label><input type="checkbox" checked={!!doc.art.guard} onChange={e=>{
                const guard=e.target.checked;
                change(d=>({...d,art:d.art && {...d.art,guard}}));
              }}/> Protect product and faces</label>}
              <button type="button" className="btn" disabled={!assets?.media} onClick={()=>{
                if (!assets) return;
                let reviewed;
                try { reviewed=reviewDesign(doc,size,assets); }
                catch { say("Couldn’t review this image. Your design is unchanged."); return; }
                change(()=>reviewed);
                say("Reviewed placement and contrast for "+size+". Undo to restore your previous look.");
              }}>Review placement and contrast</button>
              {!!doc.art.protect?.length && <button type="button" className="link" onClick={()=>change(d=>({...d,art:d.art && {...d.art,protect:[]}}))}>Remove text backing</button>}
            </>}
            <div className="field"><span>Headline style</span>
              <div className="pills">{fonts.map((f) => <button key={f.id} type="button" aria-pressed={doc.font === f.id} style={{ fontFamily: f.family }} onClick={() => change((d) => ({ ...d, font: f.id }))}>{f.label}</button>)}</div>
            </div>
            <div className="field"><span>Colours</span>
              <div className="line">
                <label className="swatch"><input type="color" value={doc.main} onChange={(e) => { const main = e.target.value; change((d) => ({ ...d, main, on: readableOn(main) }), "main"); }} />Main</label>
                <label className="swatch"><input type="color" value={doc.on} onChange={(e) => { const on = e.target.value; change((d) => ({ ...d, on }), "on"); }} />Words</label>
                {(doc.main !== brand.main || doc.on !== brand.on) && <button type="button" className="link" onClick={() => change((d) => ({ ...d, main: brand.main, on: brand.on }))}>Use brand colours</button>}
              </div>
            </div>
            </> : <>
              {shots && <p className="hint">{shots.some((s) => s.line) ? "Captions follow the voice, a few words at a time. If you change one, it shows as you typed it, all at once." : "Captions on each shot."} The words below them go on the end card.</p>}
              {doc.ai && <p className="hint">This ad uses an AI presenter. Check disclosure settings when publishing.</p>}
              {shots?.map((sh, i) => (
                <div className="field" key={`shot-${i}`}>
                  <label><span>Shot {i + 1} caption <small>{Number(sh.seconds.toFixed(1))} s</small></span>
                    <input value={sh.words} maxLength={sh.line ? 160 : 70} onChange={(e) => { const words = e.target.value; change((d) => ({ ...d, shots: d.shots?.map((x, n) => (n === i ? { ...x, words } : x)) }), `shot-${i}`); }} />
                  </label>
                  {sh.line && sh.words !== sh.line && <button type="button" className="link" onClick={() => change((d) => ({ ...d, shots: d.shots?.map((x, n) => (n === i ? { ...x, words: x.line! } : x)) }))}>Use the spoken words</button>}
                </div>
              ))}
              {doc.texts.filter((t) => t.role !== "extra" && !(t.role === "name" && doc.logo)).map((t) => (
                <label className="field" key={t.id}><span>{roleNames[t.role]}</span>
                  <input value={t.text} maxLength={120} onChange={(e) => setText(t.id, { text: e.target.value }, `type-${t.id}`)} />
                </label>
              ))}
            </>}
            <LogoControl editor value={{logo:doc.logo,logoColor:doc.logoColor,blendLogo:doc.blendLogo}} onChange={mark=>change(d=>({...d,...mark,
              art:d.art && {...d.art,logoPlate:d.logo===mark.logo ? d.art.logoPlate : undefined}}))}/>
            <div className="line">
              <button type="button" className="btn" onClick={() => { const id = newId(); change((d) => ({ ...d, texts: [...d.texts, { id, role: "extra", text: "Your text", color: d.layout === "overlay" ? "#ffffff" : undefined, align: "center" }] })); pick(id); }}>Add text</button>

              {!video && <button type="button" className="btn" onClick={toVideo}>Make a video copy</button>}
            </div>
          </>
        )}
      </div>
      {saving && <Download item={{ ...item, doc }} onClose={() => setSaving(false)} />}
    </div>
  );
}

const Head = ({ title, onDone }: { title: string; onDone: () => void }) => (
  <div className="panel-head"><h2>{title}</h2><button type="button" className="link" onClick={onDone}>Done</button></div>
);
const Scale = ({ value, set }: { value: number; set: (n: number) => void }) => (
  <label className="field"><span>Size</span><input type="range" min="0.5" max="3" step="0.05" value={value} onChange={(e) => set(+e.target.value)} /></label>
);
