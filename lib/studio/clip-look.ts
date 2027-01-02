import { editStyles, type StyleId } from "./edit-style";

// AI video analysis for Edit a video. The studio sends a few small frames, what was said and when, and what it
// found on the device; the model says whether the picture already carries words, which style suits the clip and
// which scenes to keep. It never writes words: captions come only from what was said.
export type Look = { onScreenText: boolean; style: StyleId | null; keep: boolean[]; why: string };
export type LookAsk = {
  seconds: number;
  scenes: { from: number; to: number; said: string }[];
  frames: { at: number; jpeg: string }[];
  foundText: boolean;
};
export const MOST_FRAMES = 8, MOST_FRAME_BYTES = 60_000;

export const LOOK_RULES = `You are the editor of a short vertical video ad that a business uploaded. You get frames from the clip
(with their time in seconds), each scene with its start, end and the words spoken in it, and whether the device found
text already burned into the picture. Answer with JSON only:
{"onScreenText": true|false, "style": "<id>"|"none", "keep": [true|false per scene, in order], "why": "<one short sentence>"}
- onScreenText: true if the video already carries its own captions or titles: also small, thin or one word at a time,
  anywhere in the picture, seen in two or more frames. Ignore product labels, logos, signs, packaging print and writing
  that is simply part of a filmed object.
- style: pick the one that suits what is shown and said, or "none" when onScreenText is true or nobody speaks.
  Styles: ${editStyles.map((s) => `${s.id} (${s.use})`).join("; ")}.
  billboard suits a price, number or offer; notes suits steps, tips or a how-to; gold suits fast talk; the
  speaker styles need a person in frame; notes and collage suit product shots without a person.
- keep: never false for a scene where words are said. false only for a silent scene that is blank, black, out of focus, a mistake or a restart, or shows nothing of the
  product or person. Keep at least one scene. When unsure, keep it.
- why: plain words for the business owner, under 20 words. Never invent claims, prices or reviews.`;

export function readLook(raw: unknown, scenes: number): Look | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.style === "string" ? r.style.trim().toLowerCase() : "";
  const style = editStyles.some((s) => s.id === id) ? (id as StyleId) : null;
  const keep = Array.isArray(r.keep) && r.keep.length === scenes ? r.keep.map((k) => k !== false) : new Array(scenes).fill(true);
  if (!keep.some(Boolean)) keep.fill(true);
  const why = typeof r.why === "string" ? r.why.replace(/\s+/g, " ").trim().slice(0, 160) : "";
  return { onScreenText: r.onScreenText === true, style: r.onScreenText === true ? null : style, keep, why };
}
