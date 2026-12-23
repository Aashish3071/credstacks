// Draws an ad on a canvas. The editor, the library and the downloaded files all use this one function,
// so what people see is what they get.
import { centred, fontCss, plan, type Box, type Doc, type Pen, type Plan, type Size } from "./doc";

export type Picture = { source: CanvasImageSource; w: number; h: number };
export type Assets = { media: Picture | null; logo: Picture | null };
export const MOTION_SECONDS = 6;

// Fonts load only when something uses them, and a canvas doesn't wait for them.
const wanted = [
  `600 20px "Schibsted Grotesk Variable"`,
  `600 20px "Cormorant Garamond Variable"`,
  `600 20px "Barlow Condensed"`,
];
let fontsReady: Promise<unknown> | null = null;
export const loadFonts = () =>
  (fontsReady ??= Promise.allSettled([
    ...wanted.map((f) => document.fonts.load(f, "Aa₹")),
    document.fonts.load(`600 20px "Anek Devanagari Variable"`, "अ"),
  ]));

function cover(pen: Pen, pic: Picture, to: Plan["photo"], crop: { x: number; y: number; zoom: number }, zoom: number) {
  const fit = Math.max(to.w / pic.w, to.h / pic.h) * crop.zoom * zoom;
  const w = pic.w * fit;
  const h = pic.h * fit;
  pen.save();
  pen.beginPath();
  pen.rect(to.x, to.y, to.w, to.h);
  pen.clip();
  pen.drawImage(pic.source, to.x - (w - to.w) * (crop.x / 100), to.y - (h - to.h) * (crop.y / 100), w, h);
  pen.restore();
}

const ease = (n: number) => 1 - (1 - Math.min(1, Math.max(0, n))) ** 3;
const withAlpha = (hex: string, a: number) => hex + Math.round(a * 255).toString(16).padStart(2, "0");

// time is in seconds. Leave it out for a finished, still ad.
export function draw(pen: Pen, width: number, doc: Doc, size: Size, assets: Assets, opts: { time?: number; hide?: string; zoom?: boolean } = {}): Plan {
  const { time, hide } = opts;
  const unit = width / 100;
  const p = plan(pen, doc, size, assets.logo ? assets.logo.w / assets.logo.h : null);
  pen.setTransform(unit, 0, 0, unit, 0, 0);
  pen.fillStyle = p.ground;
  pen.fillRect(0, 0, 100, p.h + 1);

  if (assets.media) {
    const push = time !== undefined && opts.zoom ? 1.14 - 0.14 * Math.min(1, time / MOTION_SECONDS) : 1;
    cover(pen, assets.media, p.photo, doc.crop[size] ?? centred, push);
  } else {
    pen.fillStyle = "#8a8a8a";
    pen.globalAlpha = 0.35;
    pen.fillRect(p.photo.x, p.photo.y, p.photo.w, p.photo.h);
    pen.globalAlpha = 1;
  }
  if (p.fade) {
    const { solid, clear } = p.fade;
    const g = pen.createLinearGradient(0, clear, 0, solid);
    // Eased stops, so no hard edge shows where the fade begins.
    for (const [at, a] of [[0, 0], [0.3, 0.16], [0.6, 0.62], [0.82, 0.93], [1, 1]]) g.addColorStop(at, withAlpha(doc.main, a));
    pen.fillStyle = g;
    pen.fillRect(0, clear, 100, p.h - clear + 1);
  }

  const enter = (i: number, paint: () => void) => {
    if (time === undefined) return paint();
    const n = ease((time - 0.25 - i * 0.18) / 0.7);
    if (n <= 0) return;
    pen.save();
    pen.globalAlpha = n;
    pen.translate(0, (1 - n) * 3);
    paint();
    pen.restore();
  };
  if (p.logo && assets.logo) {
    const { x, y, w, h } = p.logo;
    enter(0, () => pen.drawImage(assets.logo!.source, x, y, w, h));
  }
  p.boxes.forEach((b, i) => b.id !== hide && enter(i + (p.logo ? 1 : 0), () => words(pen, b)));
  pen.setTransform(1, 0, 0, 1, 0, 0);
  return p;
}

function words(pen: Pen, b: Box) {
  if (b.pill) {
    pen.fillStyle = b.pill;
    pen.beginPath();
    pen.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
    pen.fill();
  }
  pen.font = fontCss(b.font, b.weight, b.px);
  pen.fillStyle = b.color;
  pen.textBaseline = "alphabetic";
  pen.textAlign = b.pill ? "center" : b.align;
  const x = b.pill || b.align === "center" ? b.x + b.w / 2 : b.align === "right" ? b.x + b.w : b.x;
  const line = b.px * b.lead;
  const start = b.pill ? b.y + (b.h - line) / 2 : b.y;
  b.lines.forEach((l, i) => pen.fillText(l, x, start + line * i + line / 2 + b.px * 0.33));
}
