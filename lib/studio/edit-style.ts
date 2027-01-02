import type { Doc, Shot } from "./doc";
import { MAX_CAPTION } from "./video-edit";

// Edit styles: one tap restyles a whole video around its spoken words. Everything here is plain data and timing.
// style-draw.ts paints the frames, and cutout.ts finds the person so words can sit behind them.
export type StyleId = "billboard" | "layers" | "ribbon" | "neon" | "velvet" | "gold" | "notes" | "retro" | "collage";
export const editStyles: { id: StyleId; label: string; use: string; accent: string; cutout: boolean }[] = [
  { id: "billboard", label: "Billboard", use: "One huge word behind the speaker", accent: "#ffd23f", cutout: true },
  { id: "layers", label: "Layers", use: "Tall words and a moving dial behind the speaker", accent: "#f4ead7", cutout: true },
  { id: "ribbon", label: "Ribbon", use: "A glowing ribbon and glass cards", accent: "#9b6bff", cutout: true },
  { id: "neon", label: "Neon", use: "Glowing words slide past behind the speaker", accent: "#16d9e3", cutout: true },
  { id: "velvet", label: "Velvet", use: "A deep studio backdrop with a glass panel", accent: "#8e1738", cutout: true },
  { id: "gold", label: "Gold", use: "Gold words with word-by-word captions", accent: "#e8b64a", cutout: true },
  { id: "notes", label: "Notes", use: "Your clip on paper with marker notes", accent: "#e4572e", cutout: false },
  { id: "retro", label: "Retro", use: "Poster rings, bold type and film grain", accent: "#d9402b", cutout: true },
  { id: "collage", label: "Collage", use: "A paper cut-out with torn labels", accent: "#23408e", cutout: true },
];
export const styleOf = (doc: Doc) => editStyles.find((s) => s.id === doc.editStyle?.id);
export const accentOf = (doc: Doc) => doc.editStyle?.accent ?? styleOf(doc)?.accent ?? "#ffffff";

export function setEditStyle(doc: Doc, id: StyleId | null, accent?: string): Doc {
  if (!doc.shots?.length) return doc;
  if (!id) return doc.editStyle ? { ...doc, editStyle: undefined } : doc;
  if (!editStyles.some((s) => s.id === id)) return doc;
  const color = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : undefined;
  return { ...doc, editedTimeline: true, editStyle: color ? { id, accent: color } : { id } };
}

export type Word = { text: string; start: number };
// until is when the next beat takes over. strong is the one word worth shouting.
export type Beat = { at: number; until: number; words: Word[]; strong: number };

const small = new Set(("a an the and or but so if of to in on at by for from with as is are was were be been am it its it's this that these those i i'm you your you're we our they he she my me do does did not no have has had will just very can there what when how who which than then them us " +
  "है हैं का की के को से में पर और या तो ही भी यह ये वह वो एक मैं हम आप था थी थे नहीं hai hain ka ki ke ko se mein par aur ya toh hi bhi yeh ye woh ek main hum aap tha thi nahi").split(" "));
const bare = (word: string) => word.toLowerCase().replace(/^[^\p{L}\p{N}₹$€£]+|[^\p{L}\p{M}\p{N}%+]+$/gu, "");
// Numbers first, then the longest word that carries meaning.
export function strongest(words: string[]): number {
  let best = 0, top = -1;
  words.forEach((word, i) => {
    const w = bare(word);
    const score = !w ? -1 : /\p{N}/u.test(w) ? 30 + w.length : small.has(w) ? 0 : 1 + [...w].length;
    if (score > top) { best = i; top = score; }
  });
  return best;
}
// The word as it is shown large: no stray punctuation.
export const shout = (word: string) => word.replace(/^[^\p{L}\p{N}₹$€£]+|[^\p{L}\p{M}\p{N}%+]+$/gu, "") || word;

const MOST = 4;
const ends = /[.!?।]$/;
function groups(words: Word[], end: number, pauses = true): Beat[] {
  const beats: Beat[] = [];
  let run: Word[] = [];
  const flush = () => {
    if (run.length) beats.push({ at: run[0].start, until: end, words: run, strong: strongest(run.map((w) => w.text)) });
    run = [];
  };
  for (const w of words) {
    if (pauses && run.length && w.start - run[run.length - 1].start > 1.2) flush();
    run.push(w);
    if (run.length >= MOST || ends.test(w.text) || (run.length >= 2 && /[,;:]$/.test(w.text))) flush();
  }
  flush();
  // A word left on its own joins the phrase before it, unless a new sentence or a pause divides them.
  for (let i = beats.length - 1; i > 0; i--) {
    const [last, before] = [beats[i], beats[i - 1]];
    if (last.words.length > 1 || ends.test(before.words.at(-1)!.text) || (pauses && last.at - before.words.at(-1)!.start > 1.2)) continue;
    const both = [...before.words, ...last.words];
    beats.splice(i - 1, 2, { at: before.at, until: end, words: both, strong: strongest(both.map((w) => w.text)) });
  }
  return beats.map((b, i) => ({ ...b, until: beats[i + 1]?.at ?? end }));
}
// Gives every word a start time between from and to, longer words taking longer to say.
function spread(text: string, from: number, to: number): Word[] {
  const words = text.split(/\s+/).filter(Boolean);
  const weight = words.map((w) => [...w].length + 2);
  const all = weight.reduce((n, w) => n + w, 0) || 1;
  let sum = 0;
  return words.map((text, i) => {
    const start = from + ((to - from) * sum) / all;
    sum += weight[i];
    return { text, start };
  });
}
// The spoken beats of a shot. Measured timing is used while the caption still reads as the spoken line. Otherwise the
// typed caption is spread evenly over the shot.
export function beatsOf(shot: Shot): Beat[] {
  if (!shot.words.trim()) return [];
  const end = Math.min(shot.seconds, shot.heard !== undefined && shot.words === shot.line ? shot.heard + 0.4 : shot.seconds);
  if (shot.cues?.length && shot.words === shot.line) {
    const words = shot.cues.flatMap((c, i) => {
      const next = Math.min(c.until ?? Infinity, shot.cues![i + 1]?.at ?? end);
      // Nobody takes longer than about half a second a word, so a pause after a cue doesn't stretch it.
      return spread(c.text, c.at, Math.min(next, c.at + c.text.split(/\s+/).length * 0.55));
    }).filter((w) => w.start < shot.seconds - 0.05);
    return groups(words, end);
  }
  return groups(spread(shot.words, 0.1, Math.max(0.6, end * 0.92)), end, false);
}
export function beatAt(beats: Beat[], t: number): { beat: Beat; index: number; age: number } | null {
  for (let i = beats.length - 1; i >= 0; i--) if (t >= beats[i].at) return t < beats[i].until ? { beat: beats[i], index: i, age: t - beats[i].at } : null;
  return null;
}

// Puts a transcript of the whole timeline onto its shots, as captions with measured timing.
export function withSpokenWords(doc: Doc, heard: { text: string; start: number; end: number }[]): Doc {
  if (!doc.shots) return doc;
  let from = 0;
  const shots = doc.shots.map((shot) => {
    const at = from, to = (from += shot.seconds);
    // A word belongs to the shot where most of it is said.
    const words = heard.filter((w) => { const mid = (w.start + w.end) / 2; return mid >= at && mid < to; });
    if (!words.length) return shot;
    let text = "";
    const kept = words.filter((w) => (text + " " + w.text).length <= MAX_CAPTION && (text = (text + " " + w.text).trim()));
    const cues = kept.map((w, i) => ({
      at: Math.round(Math.max(0, w.start - at) * 100) / 100, until: Math.round(Math.min(shot.seconds, kept[i + 1] ? Math.max(w.end, Math.min(kept[i + 1].start, w.end + 0.6)) - at : w.end - at + 0.4) * 100) / 100, text: w.text,
    }));
    return { ...shot, words: text, line: text, cues: grouped(cues) };
  });
  return { ...doc, editedTimeline: true, shots };
}
// Plain captions show a few words at a time, so single words are joined into short cues.
function grouped(words: { at: number; until: number; text: string }[]) {
  const cues: typeof words = [];
  let size = 0;
  for (const w of words) {
    const last = cues.at(-1);
    if (last && size < MOST && w.at - last.until < 0.5 && !/[.!?।]$/.test(last.text)) {
      last.text += " " + w.text; last.until = w.until; size++;
    } else { cues.push({ ...w }); size = 1; }
  }
  return cues;
}
