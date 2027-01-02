// The edits added on top of a clip: camera moves, sound effects and pop-up cards. Each is kept on its shot, so the
// person can change or remove it. Everything is made on this device; no model is called and no file is loaded.
import { fontCss, type Doc, type Shot } from "./doc";
import { accentOf, beatsOf } from "./edit-style";

export const moves = [["none", "Still"], ["beat", "Punch on every beat"], ["punch", "Punch in at the start"], ["in", "Slow zoom in"], ["out", "Slow zoom out"]] as const;
export const sounds = [["none", "None"], ["whoosh", "Whoosh"], ["pop", "Pop"], ["hit", "Deep hit"]] as const;
export type Move = (typeof moves)[number][0];
export type Sound = (typeof sounds)[number][0];
// popAuto: Auto wrote the card, so a style that already shows the number large can leave it out.
export type Effects = { move?: Move; sound?: Sound; pop?: string; popAt?: number; popAuto?: boolean };
export const MAX_POP = 28;
const POP_SECONDS = 2.2;

export function setEffects(doc: Doc, index: number, change: Effects): Doc {
  if (!doc.shots?.[index]) return doc;
  return { ...doc, editedTimeline: true, shots: doc.shots.map((s, i) => (i === index ? { ...s, fx: { ...s.fx, ...change, ...(change.pop !== undefined && { popAuto: false }) } } : s)) };
}
export const hasEffects = (doc: Doc) => !!doc.shots?.some((s) => (s.fx?.move && s.fx.move !== "none") || (s.fx?.sound && s.fx.sound !== "none") || s.fx?.pop);
export const clearEffects = (doc: Doc): Doc => ({ ...doc, shots: doc.shots?.map(({ fx: _fx, ...s }) => s) });

// A price, a percentage or a number with its unit, copied from the words that are said. Nothing is made up.
const UNIT = /^(off|percent|rupees?|rs|dollars?|days?|weeks?|months?|years?|hours?|minutes?|mins?|seconds?|ml|l|g|gm|kg|x|times|lakh|crore|million|रुपये|रुपए|दिन)$/i;
const strip = (w: string) => w.replace(/^[^\p{L}\p{N}₹$€£]+|[^\p{L}\p{M}\p{N}%+]+$/gu, "");
export function popIn(shot: Shot): { pop: string; popAt: number } | null {
  const words = beatsOf(shot).flatMap((b) => b.words);
  for (let i = 0; i < words.length; i++) {
    const word = strip(words[i].text);
    if (!/\p{N}/u.test(word)) continue;
    const next = strip(words[i + 1]?.text ?? "");
    const before = strip(words[i - 1]?.text ?? "");
    const money = /^(rs|inr|₹|\$)$/i.test(before) ? before + " " : "";
    const pop = money + word + (UNIT.test(next) ? " " + next : "");
    // A number on its own means little on a card unless it is a price or a percentage.
    if (pop === word && !/[₹$€£%]/.test(word) && word.length < 2) continue;
    return { pop: pop.slice(0, MAX_POP), popAt: Math.round(words[i].start * 100) / 100 };
  }
  return null;
}

// The first draft of the edits: a move on every scene, a sound on the cuts and a card for a price or number.
// A clip with its own words on screen gets only gentle zooms, so the words are not cropped, and no cards over them.
export function addEffects(doc: Doc, textOnScreen = false): Doc {
  if (!doc.shots?.length) return doc;
  let at = 0, sounded = -10;
  const shots = doc.shots.map((s, i) => {
    const pop = textOnScreen ? null : popIn(s);
    const move: Move = textOnScreen || !s.words.trim() ? (i % 2 ? "out" : "in") : "beat";
    // Not on every cut: a sound every second or two is tiring.
    const sound: Sound = i === 0 ? "hit" : at - sounded >= 3 ? "whoosh" : "none";
    if (sound !== "none") sounded = at;
    at += s.seconds;
    const fx: Effects = { move, sound, ...(pop && { ...pop, popAuto: true }) };
    return { ...s, fx };
  });
  return { ...doc, editedTimeline: true, shots };
}

// ---- Camera ----

const smooth = (n: number) => { const x = Math.min(1, Math.max(0, n)); return x * x * (3 - 2 * x); };
// How far the camera is in, t seconds into the shot. 1 is the whole frame.
export function zoomAt(shot: Shot, t: number): number {
  const move = shot.fx?.move, whole = shot.seconds || 1;
  if (move === "in") return 1 + 0.08 * smooth(t / whole);
  if (move === "out") return 1.08 - 0.08 * smooth(t / whole);
  if (move === "punch") return 1.06 + 0.1 * (1 - smooth(t / 0.3));
  if (move === "beat") {
    const beats = beatsOf(shot);
    // Without captions the beat is every two seconds.
    const starts = beats.length ? beats.map((b) => b.at) : Array.from({ length: Math.ceil(whole / 2) }, (_, i) => i * 2);
    let n = -1;
    while (n + 1 < starts.length && starts[n + 1] <= t) n++;
    if (n < 0) return 1;
    const level = (i: number) => (i % 2 ? 1.12 : 1);
    const from = n === 0 ? 1.08 : level(n - 1);
    return from + (level(n) - from) * smooth((t - starts[n]) / 0.14);
  }
  return 1;
}
// The frame as the camera sees it. Cropping leans upward, where faces usually are.
export function camera() {
  let canvas: HTMLCanvasElement | null = null;
  return <P extends { source: CanvasImageSource; w: number; h: number }>(media: P, shot: Shot | undefined, t: number): P => {
    const z = shot ? zoomAt(shot, t) : 1;
    if (z <= 1.001) return media;
    canvas ??= document.createElement("canvas");
    if (canvas.width !== media.w || canvas.height !== media.h) { canvas.width = media.w; canvas.height = media.h; }
    const w = media.w / z, h = media.h / z;
    canvas.getContext("2d")!.drawImage(media.source, (media.w - w) / 2, (media.h - h) * 0.38, w, h, 0, 0, media.w, media.h);
    return { ...media, source: canvas };
  };
}

// ---- Pop-up card ----

// Styles that set the strongest word of each phrase very large, and a number is always the strongest.
const BIG = new Set(["billboard", "layers", "neon", "velvet", "gold", "retro", "collage"]);
export const popRepeats = (doc: Doc, shot: Shot) => !!shot.fx?.popAuto && BIG.has(doc.editStyle?.id ?? "") && /\p{N}/u.test(shot.words);
// Seconds since the card came in, or null while there is none on screen.
export function popAge(doc: Doc, shot: Shot | undefined, t: number): number | null {
  if (!shot?.fx?.pop?.trim() || popRepeats(doc, shot)) return null;
  const age = t - Math.min(shot.fx.popAt ?? 0.2, Math.max(0, shot.seconds - 0.8));
  return age < 0 || age > POP_SECONDS ? null : age;
}

export function drawPop(pen: CanvasRenderingContext2D, width: number, height: number, doc: Doc, shot: Shot | undefined, t: number) {
  const age = popAge(doc, shot, t);
  if (age === null) return;
  const text = shot!.fx!.pop!.trim();
  // Springs in past full size, settles, then shrinks away.
  const into = Math.min(1, age / 0.28), out = Math.min(1, Math.max(0, (POP_SECONDS - age) / 0.2));
  const scale = (1 + 2.7 * (into - 1) ** 3 + 1.7 * (into - 1) ** 2) * (0.85 + 0.15 * out);
  if (scale <= 0) return;
  const unit = width / 100;
  pen.save();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.font = fontCss("sans", 800, 9 * unit);
  const fit = Math.min(1, (76 * unit) / pen.measureText(text).width);
  pen.font = fontCss("sans", 800, 9 * unit * fit);
  const w = pen.measureText(text).width + 9 * unit, h = 15 * unit;
  pen.translate(width / 2, height * 0.12);
  pen.rotate(-0.035);
  pen.scale(scale, scale);
  pen.globalAlpha = out;
  pen.shadowColor = "rgba(0,0,0,.35)"; pen.shadowBlur = 3 * unit; pen.shadowOffsetY = unit;
  pen.fillStyle = accentOf(doc) === "#ffffff" ? "#ffd23f" : accentOf(doc);
  pen.beginPath(); pen.roundRect(-w / 2, -h / 2, w, h, 3 * unit); pen.fill();
  pen.shadowColor = "transparent";
  pen.fillStyle = darkOn(pen.fillStyle as string) ? "#171717" : "#ffffff";
  pen.textAlign = "center"; pen.textBaseline = "middle";
  pen.fillText(text, 0, 0.4 * unit);
  pen.restore();
}
const darkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140;
};

// ---- Sound effects ----

// When each effect is heard, in seconds from the start of the video. A card brings its own pop.
export function cues(doc: Doc): { at: number; sound: Exclude<Sound, "none"> }[] {
  const out: { at: number; sound: Exclude<Sound, "none"> }[] = [];
  let from = 0;
  for (const s of doc.shots ?? []) {
    const { sound, pop, popAt } = s.fx ?? {};
    // A whoosh peaks in its middle, so it starts just before the cut.
    if (sound && sound !== "none") out.push({ at: Math.max(0, from - (sound === "whoosh" ? 0.16 : 0)), sound });
    if (pop?.trim()) out.push({ at: from + Math.min(popAt ?? 0.2, Math.max(0, s.seconds - 0.8)), sound: "pop" });
    from += s.seconds;
  }
  return out;
}
export function synth(sound: Exclude<Sound, "none">, rate: number): Float32Array {
  const seconds = sound === "whoosh" ? 0.38 : sound === "hit" ? 0.45 : 0.13;
  const out = new Float32Array(Math.round(seconds * rate));
  // The same noise every time, so two renders of one video sound the same.
  let seed = 7, low = 0, band = 0, phase = 0;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, x = i / out.length;
    if (sound === "whoosh") {
      const f = 2 * Math.sin((Math.PI * (300 + 3200 * Math.sin(Math.PI * x))) / rate);
      low += f * band; band += f * (noise() - low - 0.8 * band);
      out[i] = band * Math.sin(Math.PI * x) ** 2 * 0.22;
    } else if (sound === "pop") {
      phase += (2 * Math.PI * (320 + 700 * Math.min(1, t / 0.05))) / rate;
      out[i] = Math.sin(phase) * Math.min(1, t / 0.004) * Math.exp(-t * 34) * 0.4;
    } else {
      phase += (2 * Math.PI * (48 + 90 * Math.exp(-t * 14))) / rate;
      out[i] = (Math.sin(phase) * Math.exp(-t * 8) + noise() * Math.exp(-t * 90) * 0.35) * Math.min(1, t / 0.003) * (1 - x) * 0.6;
    }
  }
  return out;
}
