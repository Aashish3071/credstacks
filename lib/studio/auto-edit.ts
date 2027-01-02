import type { Doc, Shot } from "./doc";
import { withSpokenWords, type StyleId } from "./edit-style";

// Auto editing for a video someone uploads: the studio listens to it, cuts the silences, writes the captions and
// picks a style. The person only presses Edit. Everything here is plain timing; nothing is called.
type Heard = { text: string; start: number; end: number };
// A pause longer than this is cut. Speech keeps a little air before and after it.
export const LONGEST_PAUSE = 0.8;
// Sounds made while thinking. They are cut out with the pauses, wherever the transcript has them.
const FILLER = /^(u+m+|u+h+|u+h*m+|e+r+m*|a+h+|h+m+|m+m+)[.,!?…]*$/i;
const BEFORE = 0.25, AFTER = 0.4, SHORTEST = 1;
const MOST_SHOTS = 30;

// The parts of each clip where someone is talking. A clip with no speech in it stays whole, as it may show the product.
export function cutSilences(doc: Doc, heard: Heard[]): { doc: Doc; heard: Heard[]; cut: number } {
  if (!doc.uploadedVideo || !doc.shots?.length || !heard.length) return { doc, heard, cut: 0 };
  const shots: Shot[] = [], moved: Heard[] = [];
  let from = 0, to = 0;
  for (const shot of doc.shots) {
    const at = from;
    from += shot.seconds;
    const words = heard.filter((w) => { const mid = (w.start + w.end) / 2; return mid >= at && mid < at + shot.seconds; })
      .map((w) => ({ ...w, start: Math.max(0, w.start - at), end: Math.min(shot.seconds, w.end - at) }));
    if (!words.length) { shots.push(shot); to += shot.seconds; continue; }
    // Runs of words with no long pause between them.
    const runs: Heard[][] = [];
    const fillers: Heard[] = [];
    let broken = false;
    for (const w of words) {
      if (FILLER.test(w.text.trim())) { fillers.push(w); broken = true; continue; }
      const run = runs.at(-1);
      if (run && !broken && w.start - run.at(-1)!.end <= LONGEST_PAUSE) run.push(w); else runs.push([w]);
      broken = false;
    }
    if (!runs.length) { shots.push(shot); to += shot.seconds; continue; }
    // The air around a run stops where a filler begins.
    const parts = runs.map((run) => {
      const first = run[0].start, last = run.at(-1)!.end;
      return [Math.max(0, first - BEFORE, ...fillers.filter((f) => f.end <= first + 0.05).map((f) => f.end)),
        Math.min(shot.seconds, last + AFTER, ...fillers.filter((f) => f.start >= last - 0.05).map((f) => f.start))];
    })
      .map(([a, b]) => b - a >= SHORTEST ? [a, b] : [Math.max(0, Math.min(a, shot.seconds - SHORTEST)), Math.min(shot.seconds, Math.max(b, a + SHORTEST))]);
    // Parts that overlap after padding become one.
    const joined: number[][] = [];
    for (const [a, b] of parts) { const last = joined.at(-1); if (last && a <= last[1]) last[1] = Math.max(last[1], b); else joined.push([a, b]); }
    for (const [a, b] of joined) {
      const seconds = Math.round((b - a) * 1000) / 1000;
      const { line: _line, cues: _cues, ...plain } = shot;
      void _line; void _cues;
      shots.push({ ...plain, words: "", sourceStart: Math.round(((shot.sourceStart ?? 0) + a) * 1000) / 1000, seconds });
      for (const w of words) if (!fillers.includes(w) && w.start >= a && w.end <= b + 0.05) moved.push({ text: w.text, start: to + w.start - a, end: to + Math.min(w.end, b) - a });
      to += seconds;
    }
  }
  if (shots.length > MOST_SHOTS) return { doc, heard, cut: 0 };
  const cut = Math.round((from - to) * 10) / 10;
  return cut < 0.3 ? { doc, heard, cut: 0 } : { doc: { ...doc, editedTimeline: true, shots }, heard: moved, cut };
}

// The style that suits what is said. A price, number or offer gets one huge word; a list or how-to gets notes;
// fast talk gets word-by-word captions; anything else gets tall words behind the speaker.
export function pickStyle(words: string, seconds: number): StyleId {
  const said = words.toLowerCase();
  const count = said.split(/\s+/).filter(Boolean).length;
  if (/[₹$%]|\d|\b(offer|sale|discount|off|free|price|rupees?)\b/.test(said)) return "billboard";
  if (/\b(how to|steps?|tips?|first|second|third|reasons?|ways?)\b/.test(said)) return "notes";
  if (seconds > 0 && count / seconds > 2.8) return "gold";
  return "layers";
}

// Listens once, then edits: silences cut (uploaded clips), captions from the speech, and a style for the words.
export function autoEdit(doc: Doc, heard: Heard[]): { doc: Doc; style: StyleId | null; cut: number } {
  const trimmed = cutSilences(doc, heard);
  const captioned = heard.length ? withSpokenWords(trimmed.doc, trimmed.heard) : trimmed.doc;
  const words = (captioned.shots ?? []).map((s) => s.words).join(" ").trim();
  const seconds = (captioned.shots ?? []).reduce((n, s) => n + s.seconds, 0);
  return { doc: captioned, style: words ? pickStyle(words, seconds) : null, cut: trimmed.cut };
}

// ---- Free checks that look and listen in the browser. No model is called. ----

// Where someone is making sound, from the loudness alone: used for cutting pauses when the words can't be heard.
// samples: one channel of the clip's sound; rate: samples a second.
export function loudSpans(samples: Float32Array, rate: number): Heard[] {
  const step = Math.max(1, Math.round(rate * 0.05));
  const levels: number[] = [];
  for (let i = 0; i < samples.length; i += step) {
    let sum = 0, n = 0;
    for (let j = i; j < Math.min(samples.length, i + step); j++) { sum += samples[j] * samples[j]; n++; }
    levels.push(Math.sqrt(sum / Math.max(1, n)));
  }
  if (!levels.length) return [];
  const sorted = [...levels].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)], top = sorted[Math.floor(sorted.length * 0.95)];
  // Quiet if close to the room's own noise; a clip that is loud all through has no pauses to find.
  if (top < 0.01 || top < floor * 3) return [];
  const line = Math.max(0.006, floor + (top - floor) * 0.15);
  const spans: Heard[] = [];
  levels.forEach((level, i) => {
    if (level < line) return;
    const start = i * 0.05, end = start + 0.05, last = spans.at(-1);
    if (last && start - last.end <= 0.3) last.end = end; else spans.push({ text: "", start, end });
  });
  return spans.filter((s) => s.end - s.start >= 0.15);
}

// Whether a picture already carries text, and where. Lettering makes many sharp light-dark steps along a row,
// so the frame is cut into bands and each band's count of steps is measured. A band is text when it stands out
// from the rest of the picture in most of the frames looked at.
export type Band = "top" | "middle" | "bottom";
export function textBands(frames: { data: Uint8ClampedArray; width: number; height: number }[]): Band[] {
  if (!frames.length) return [];
  const BANDS = 12, hits = new Array(BANDS).fill(0);
  for (const f of frames) {
    const density = new Array(BANDS).fill(0), rows = f.height / BANDS;
    for (let y = 0; y < f.height; y++) {
      const b = Math.min(BANDS - 1, Math.floor(y / rows));
      let steps = 0, prev = -1;
      for (let x = 0; x < f.width; x++) {
        const i = (y * f.width + x) * 4, l = f.data[i] * 0.3 + f.data[i + 1] * 0.59 + f.data[i + 2] * 0.11;
        if (prev >= 0 && Math.abs(l - prev) > 70) steps++;
        prev = l;
      }
      density[b] += steps / f.width / rows;
    }
    const middle = [...density].sort((a, b) => a - b)[Math.floor(BANDS / 2)];
    density.forEach((d, b) => { if (d > 0.06 && d > middle * 2.5) hits[b]++; });
  }
  const need = Math.max(1, Math.ceil(frames.length * 0.6)), out = new Set<Band>();
  hits.forEach((n, b) => { if (n >= need) out.add(b < BANDS / 3 ? "top" : b >= (BANDS * 2) / 3 ? "bottom" : "middle"); });
  return (["top", "middle", "bottom"] as Band[]).filter((b) => out.has(b));
}

// A small colour summary of a frame, for telling when the picture changes to a new scene.
export function signature(f: { data: Uint8ClampedArray; width: number; height: number }): number[] {
  const bins = new Array(48).fill(0);
  let n = 0;
  for (let i = 0; i < f.data.length; i += 16) {
    bins[f.data[i] >> 4]++; bins[16 + (f.data[i + 1] >> 4)]++; bins[32 + (f.data[i + 2] >> 4)]++; n++;
  }
  return bins.map((v) => v / Math.max(1, n));
}
// The times where the picture jumps: a big change from one look to the next, and no cut closer than two seconds.
export function sceneCuts(looks: { at: number; sig: number[] }[]): number[] {
  const cuts: number[] = [];
  for (let i = 1; i < looks.length; i++) {
    let d = 0;
    for (let b = 0; b < looks[i].sig.length; b++) d += Math.abs(looks[i].sig[b] - looks[i - 1].sig[b]);
    const at = (looks[i].at + looks[i - 1].at) / 2;
    if (d / 3 > 0.45 && at - (cuts.at(-1) ?? 0) >= 2) cuts.push(Math.round(at * 100) / 100);
  }
  return cuts;
}
// Splits the clip's shots at those times, so each scene can be cut and captioned on its own.
export function splitAtCuts(doc: Doc, cuts: number[]): Doc {
  if (!doc.uploadedVideo || !doc.shots?.length || !cuts.length) return doc;
  const shots: Shot[] = [];
  let from = 0;
  for (const shot of doc.shots) {
    const at = from;
    from += shot.seconds;
    const inside = cuts.map((c) => c - at).filter((c) => c >= 1 && c <= shot.seconds - 1);
    let start = 0;
    for (const c of [...inside, shot.seconds]) {
      const { line: _line, cues: _cues, ...plain } = shot;
      void _line; void _cues;
      shots.push(inside.length ? { ...plain, words: "", sourceStart: Math.round(((shot.sourceStart ?? 0) + start) * 1000) / 1000, seconds: Math.round((c - start) * 1000) / 1000 } : shot);
      start = c;
    }
  }
  return shots.length > MOST_SHOTS || shots.length === doc.shots.length ? doc : { ...doc, editedTimeline: true, shots };
}
