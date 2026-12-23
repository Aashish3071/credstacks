// The design of one ad. Words, colours and photo are shared by every size. Each size keeps its own
// positions, stored as distances from where the layout would put things, so text still flows after edits.
import type { Lang } from "./recipes";

export type Size = "4:5" | "9:16" | "1:1";
export type Layout = "overlay" | "panel" | "frame";
export type Font = "sans" | "serif" | "condensed";
export type Tint = "main" | "on" | string;

export const sizes: { id: Size; label: string; use: string; h: number }[] = [
  { id: "4:5", label: "Feed", use: "Instagram and Facebook feed", h: 125 },
  { id: "9:16", label: "Story or Reel", use: "Stories, Reels and Shorts", h: 1600 / 9 },
  { id: "1:1", label: "Square", use: "Marketplaces and WhatsApp", h: 100 },
];
export const layouts: { id: Layout; label: string }[] = [
  { id: "overlay", label: "Full photo" },
  { id: "panel", label: "Words on top" },
  { id: "frame", label: "Framed" },
];
export const fonts: { id: Font; label: string; family: string }[] = [
  { id: "sans", label: "Modern", family: `"Schibsted Grotesk Variable", "Anek Devanagari Variable", sans-serif` },
  { id: "serif", label: "Elegant", family: `"Cormorant Garamond Variable", "Anek Devanagari Variable", serif` },
  { id: "condensed", label: "Bold", family: `"Barlow Condensed", "Anek Devanagari Variable", sans-serif` },
];

export type Role = "name" | "headline" | "detail" | "cta" | "extra";
export type Text = { id: string; role: Role; text: string; font?: Font; color?: Tint; align?: "left" | "center" | "right" };
export type Nudge = { dx: number; dy: number; scale: number };
export type Crop = { x: number; y: number; zoom: number };

export type Doc = {
  layout: Layout;
  font: Font;
  main: string;
  on: string;
  media: { blob: string; kind: "image" | "video"; poster?: string } | null;
  logo: string | null;
  texts: Text[];
  nudge: Partial<Record<Size, Record<string, Nudge>>>;
  crop: Partial<Record<Size, Crop>>;
};

export const roleNames: Record<Role, string> = { name: "Business name", headline: "Headline", detail: "Details", cta: "Button", extra: "Text" };
export const still: Nudge = { dx: 0, dy: 0, scale: 1 };
export const centred: Crop = { x: 50, y: 50, zoom: 1 };
export const heightOf = (size: Size) => sizes.find((s) => s.id === size)!.h;

export function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#161616" : "#ffffff";
}

export type Box = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  px: number;
  lead: number;
  lines: string[];
  font: Font;
  weight: number;
  color: string;
  align: "left" | "center" | "right";
  pill?: string;
};
export type Plan = {
  h: number;
  ground: string;
  photo: { x: number; y: number; w: number; h: number };
  // Where the colour behind the words is solid, and where it has faded out.
  fade: { solid: number; clear: number } | null;
  logo: Box | null;
  boxes: Box[];
};

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const hindi = /[\u0900-\u097f]/;
export const fontCss = (font: Font, weight: number, px: number) => `${weight} ${px}px ${fonts.find((f) => f.id === font)!.family}`;

function wrap(pen: Pen, text: string, max: number): string[] {
  const lines: string[] = [];
  for (const part of text.split("\n")) {
    let line = "";
    for (const word of part.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && pen.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

const PAD = 6;

// All numbers are in hundredths of the ad's width.
export function plan(pen: Pen, doc: Doc, size: Size, logoShape: number | null): Plan {
  const h = heightOf(size);
  const flat = size === "1:1";
  const framed = doc.layout === "frame";
  const ground = framed ? doc.on : doc.main;
  const ink = framed ? doc.main : doc.on;
  const tint = (c: Tint | undefined, fallback: string) => (c === "main" ? doc.main : c === "on" ? doc.on : (c ?? fallback));
  const nudge = (id: string) => doc.nudge[size]?.[id] ?? still;

  const set = (t: Text, base: number, max: number, most: number): Box => {
    const { scale } = nudge(t.id);
    const deva = hindi.test(t.text);
    const big = t.role === "headline";
    // Words of the brand's font only for the headline. Small text stays in the plain one so it can be read.
    const font = t.font ?? (big ? doc.font : "sans");
    const weight = big || t.role === "name" || t.role === "cta" ? 600 : 500;
    const lead = deva ? 1.24 : big ? 1.02 : 1.18;
    let px = base * scale;
    let lines: string[];
    for (;;) {
      pen.font = fontCss(font, weight, px * 10);
      lines = wrap(pen, t.text, max * 10);
      const widest = Math.max(...lines.map((l) => pen.measureText(l).width)) / 10;
      if ((lines.length <= most && widest <= max) || px < 2.4) {
        return { id: t.id, x: 0, y: 0, w: widest, h: lines.length * px * lead, px, lead, lines, font, weight, color: tint(t.color, ink), align: t.align ?? "left" };
      }
      px *= 0.94;
    }
  };

  const wide = 100 - PAD * 2;
  const of = (role: Role) => doc.texts.find((t) => t.role === role && t.text.trim());
  const blocks: { box: Box; gap: number }[] = [];
  const gap = flat ? 2.4 : 3.2;
  let logo: Box | null = null;

  if (doc.logo && logoShape) {
    const { scale } = nudge("logo");
    // Same area for wide and square logos, so neither looks larger than the other.
    const hgt = Math.min(11, Math.sqrt(110 / logoShape)) * scale;
    logo = { id: "logo", x: 0, y: 0, w: hgt * logoShape, h: hgt, px: 0, lead: 0, lines: [], font: "sans", weight: 0, color: "", align: "left" };
    blocks.push({ box: logo, gap });
  } else {
    const name = of("name");
    if (name) blocks.push({ box: set(name, 4.3, wide, 2), gap });
  }
  const headline = of("headline");
  if (headline) {
    const f = headline.font ?? doc.font;
    const base = hindi.test(headline.text) ? 9.4 : f === "serif" ? 12.2 : f === "condensed" ? 13 : 10;
    blocks.push({ box: set(headline, base * (flat ? 0.82 : 1), wide, 4), gap: gap + 0.6 });
  }

  const detail = of("detail");
  const cta = of("cta");
  const side: Box[] = [];
  const pill = (t: Text) => {
    const b = set(t, 4.3, wide - 8, 1);
    return { ...b, w: b.w + 8, h: b.px * 1.18 + 4.8, color: tint(t.color, ground), pill: ink } as Box;
  };
  const button = cta ? pill(cta) : null;
  if (detail) {
    let d = set(detail, 5, wide, 2);
    // Price beside the button where both fit, otherwise the button goes underneath.
    const room = button ? wide - button.w - 4 : wide;
    if (button && d.w > room) {
      const small = set(detail, 5, Math.max(room, 24), 2);
      if (small.px > 3.9) d = small;
    }
    if (button && d.w <= room) {
      const tall = Math.max(d.h, button.h);
      d.y = (tall - d.h) / 2;
      button.y = (tall - button.h) / 2;
      button.x = wide - button.w;
      side.push(d, button);
      blocks.push({ box: { ...d, id: "", h: tall }, gap: 0 });
    } else {
      blocks.push({ box: d, gap });
      if (button) blocks.push({ box: button, gap: 0 });
    }
  } else if (button) blocks.push({ box: button, gap: 0 });

  const total = blocks.reduce((sum, b, i) => sum + b.box.h + (i < blocks.length - 1 ? b.gap : 0), 0);
  // Reels and Stories cover the bottom and top edges with their own buttons, so words keep clear of them.
  const foot = size === "9:16" ? 16 : PAD;
  const head = size === "9:16" ? 18 : PAD;
  const top = doc.layout === "panel" ? head : h - foot - total;

  let y = top;
  const boxes: Box[] = [];
  for (const { box, gap: after } of blocks) {
    if (box.id) {
      box.y = y;
      box.x = PAD + (box.align === "center" ? (wide - box.w) / 2 : box.align === "right" ? wide - box.w : 0);
      if (box !== logo) boxes.push(box);
    } else for (const s of side) boxes.push({ ...s, x: PAD + s.x, y: y + s.y });
    y += box.h + after;
  }
  for (const t of doc.texts) {
    if (t.role !== "extra" || !t.text.trim()) continue;
    const b = set(t, 6, wide, 6);
    boxes.push({ ...b, x: (100 - b.w) / 2, y: h * 0.3 });
  }
  for (const b of logo ? [...boxes, logo] : boxes) {
    const n = nudge(b.id);
    b.x += n.dx;
    b.y += n.dy;
  }

  const photo =
    doc.layout === "overlay"
      ? { x: 0, y: 0, w: 100, h: Math.min(h, top + total * 0.62) }
      : doc.layout === "panel"
        ? { x: 0, y: top + total + PAD, w: 100, h: h - (top + total + PAD) }
        : { x: PAD, y: size === "9:16" ? 14 : PAD, w: wide, h: top - PAD * 0.9 - (size === "9:16" ? 14 : PAD) };
  return {
    h,
    ground,
    photo: { ...photo, h: Math.max(photo.h, 10) },
    fade: doc.layout === "overlay" ? { solid: top + total * 0.45, clear: Math.max(0, top - 22) } : null,
    logo,
    boxes,
  };
}

export type NewAd = {
  layout: Layout;
  font: Font;
  main: string;
  on: string;
  logo: string | null;
  media: Doc["media"];
  name: string;
  headline: string;
  detail: string;
  cta: string;
};
export const newDoc = ({ name, headline, detail, cta, ...look }: NewAd): Doc => ({
  ...look,
  texts: [
    { id: "name", role: "name", text: name },
    { id: "headline", role: "headline", text: headline },
    { id: "detail", role: "detail", text: detail },
    { id: "cta", role: "cta", text: cta },
  ],
  nudge: {},
  crop: {},
});

// "Tan leather handbag" reads as "Meet the tan leather handbag" mid-line. Names such as "iPhone" or "Royal Enfield" stay as typed.
const midLine = (s: string) => (/^\p{Lu}\p{Ll}+(\s\p{Ll}[\p{Ll}\s-]*)+$/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

export function fillLine(line: string, subject: string, lang: Lang) {
  const typed = subject.trim();
  const name = typed ? (line.startsWith("{x}") ? typed : midLine(typed)) : { en: "product", hinglish: "product", hi: "प्रोडक्ट" }[lang];
  const text = line.replace("{x}", name);
  return line.startsWith("{x}") && !typed ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
