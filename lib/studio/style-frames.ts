// Joins the pieces of an edit style: the plain frame, the person cut out of it, and the painted design.
import { heightOf, type Doc, type Size } from "./doc";
import { draw, type Assets } from "./draw";
import { Cutout } from "./cutout";
import { beatsOf, setEditStyle, type StyleId } from "./edit-style";
import { drawStyled, needsCutout } from "./style-draw";

export function stylist(target: HTMLCanvasElement, doc: Doc, size: Size) {
  const clip = Object.assign(document.createElement("canvas"), { width: target.width, height: target.height });
  const pen = clip.getContext("2d")!;
  const cutout = needsCutout(doc) ? new Cutout(target.width, target.height) : null;
  return async (assets: Assets, shot: number, time: number) => {
    draw(pen, clip.width, doc, size, assets, { index: shot, time, caption: "", layer: "base" });
    drawStyled(target, doc, size, clip, cutout && (await cutout.find(clip, shot)), { shot, time });
  };
}

// The same moment of the person's own clip in each style, for choosing one. Shots without a caption show sample words.
export async function styleStills(doc: Doc, size: Size, shot: number, assets: Assets, ids: readonly StyleId[], sample: string, show: (id: StyleId, url: string) => void, live: () => boolean) {
  const width = 360, height = Math.round((width * heightOf(size)) / 100);
  const target = Object.assign(document.createElement("canvas"), { width, height });
  const shots = doc.shots!.map((s) => (s.words.trim() ? s : { ...s, words: sample }));
  const filled = { ...doc, shots };
  const beat = beatsOf(shots[shot])[0];
  const time = beat ? Math.min(beat.until - 0.15, beat.at + 1) : 0;
  const clip = Object.assign(document.createElement("canvas"), { width, height });
  draw(clip.getContext("2d")!, width, filled, size, assets, { index: shot, time, caption: "", layer: "base" });
  // One cut-out serves every style.
  const cut = await new Cutout(width, height).find(clip, shot).catch(() => null);
  for (const id of ids) {
    if (!live()) return;
    drawStyled(target, setEditStyle(filled, id), size, clip, cut, { shot, time });
    show(id, target.toDataURL("image/jpeg", 0.82));
    await new Promise((r) => setTimeout(r));
  }
}
