import type { Doc, Shot } from "./doc";
import { withSpokenWords, type StyleId } from "./edit-style";

// Auto editing for a video someone uploads: the studio listens to it, cuts the silences, writes the captions and
// picks a style. The person only presses Edit. Everything here is plain timing; nothing is called.
type Heard = { text: string; start: number; end: number };
// A pause longer than this is cut. Speech keeps a little air before and after it.
export const LONGEST_PAUSE = 1.2;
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
    for (const w of words) {
      const run = runs.at(-1);
      if (run && w.start - run.at(-1)!.end <= LONGEST_PAUSE) run.push(w); else runs.push([w]);
    }
    const parts = runs.map((run) => [Math.max(0, run[0].start - BEFORE), Math.min(shot.seconds, run.at(-1)!.end + AFTER)])
      .map(([a, b]) => b - a >= SHORTEST ? [a, b] : [Math.max(0, Math.min(a, shot.seconds - SHORTEST)), Math.min(shot.seconds, Math.max(b, a + SHORTEST))]);
    // Parts that overlap after padding become one.
    const joined: number[][] = [];
    for (const [a, b] of parts) { const last = joined.at(-1); if (last && a <= last[1]) last[1] = Math.max(last[1], b); else joined.push([a, b]); }
    for (const [a, b] of joined) {
      const seconds = Math.round((b - a) * 1000) / 1000;
      const { line: _line, cues: _cues, ...plain } = shot;
      void _line; void _cues;
      shots.push({ ...plain, words: "", sourceStart: Math.round(((shot.sourceStart ?? 0) + a) * 1000) / 1000, seconds });
      for (const w of words) if (w.start >= a && w.end <= b + 0.05) moved.push({ text: w.text, start: to + w.start - a, end: to + Math.min(w.end, b) - a });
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
