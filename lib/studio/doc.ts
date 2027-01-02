// The design of one ad. Words, colours and photo are shared by every size. Each size keeps its own
// positions, stored as distances from where the layout would put things, so text still flows after edits.
import { obstructs } from "./protection";
import type { Lang } from "./recipes";

export type Size = "4:5" | "9:16" | "1:1" | "1.91:1";
// The design families. Every one works in all three sizes, and the words, colours and photo carry between them.
export type Layout = "overlay" | "panel" | "frame" | "split" | "poster" | "card" | "offer" | "minimal" | "end";
export type Font = "sans" | "serif" | "condensed";
export type Tint = "main" | "on" | string;

export const sizes: { id: Size; label: string; use: string; h: number }[] = [
  { id: "4:5", label: "Feed", use: "Instagram and Facebook feed", h: 125 },
  { id: "9:16", label: "Story or Reel", use: "Stories, Reels and Shorts", h: 1600 / 9 },
  { id: "1:1", label: "Square", use: "Marketplaces and WhatsApp", h: 100 },
];
export const imageSizes: typeof sizes = [
  ...sizes, {id:"1.91:1",label:"Landscape",use:"Google landscape",h:100*628/1200}
];
export const layouts: { id: Layout; label: string }[] = [
  { id: "overlay", label: "Full photo" },
  { id: "panel", label: "Words on top" },
  { id: "frame", label: "Framed" },
  { id: "split", label: "Side by side" },
  { id: "poster", label: "Poster" },
  { id: "card", label: "Caption card" },
  { id: "offer", label: "Big offer" },
  { id: "minimal", label: "Minimal" },
  { id: "end", label: "End card" },
];
export const fonts: { id: Font; label: string; family: string }[] = [
  { id: "sans", label: "Modern", family: `"Schibsted Grotesk Variable", "Anek Devanagari Variable", sans-serif` },
  { id: "serif", label: "Elegant", family: `"Cormorant Garamond Variable", "Anek Devanagari Variable", serif` },
  { id: "condensed", label: "Bold", family: `"Barlow Condensed", "Anek Devanagari Variable", sans-serif` },
];

// price, was and badge come only from what the person typed (see readFacts). Nothing is made up.
export type Role = "name" | "headline" | "detail" | "cta" | "extra" | "price" | "was" | "badge";
export type Text = { id: string; role: Role; text: string; font?: Font; color?: Tint; align?: "left" | "center" | "right" };
export type Nudge = { dx: number; dy: number; scale: number };
export type Crop = { x: number; y: number; zoom: number };
// Where the subject sits in the photo, in percent of its width and height.
export type Focus = { x: number; y: number; w: number; h: number };

export type Doc = {
  fullArtwork?: boolean;
  art?: Pick<import("./direction").Direction, "position" | "align" | "scale"> & { integrated?: boolean; autoReview?: boolean; protect?: string[]; regions?: Focus[]; guard?: boolean; logoRight?: boolean; logoGrouped?: boolean; logoPlate?: string; reviewWarning?: string };
  layout: Layout;
  font: Font;
  main: string;
  on: string;
  media: { blob: string; kind: "image" | "video"; poster?: string } | null;
  logo: string | null;
  logoColor?: string;
  blendLogo?: boolean;
  texts: Text[];
  nudge: Partial<Record<Size, Record<string, Nudge>>>;
  crop: Partial<Record<Size, Crop>>;
  focus?: Focus;
  // Videos close on an end card with the same words (layout "end"). Off only when the person turns it off.
  ending?: boolean;
  // A product video of several shots, played in order. Each has its own caption. blob is missing until it is made.
  shots?: Shot[];
  // Music under a product video, as a stored file.
  music?: string;
  // Presenter provenance stays in Studio. The product is composited from the original poster.
  sequence?: boolean;
  // An edited copy may be shorter than the original 30-second production.
  editedTimeline?: boolean;
  protectPack?: boolean;
  importedDemo?: boolean;
  // User-uploaded video source; no generated soundtrack or automatic end card.
  uploadedVideo?: boolean;
  // A one-tap look for the whole video (see edit-style.ts).
  editStyle?: { id: import("./edit-style").StyleId; accent?: string };
  audioMix?: { source?: number; voice?: number; music?: number };
  handsOn?: boolean;
  heldPhoto?: string;
  productOverlay?: boolean;
  presenterPhoto?: string;
  ai?: boolean;
};
// line and voice: the words spoken over the shot and their sound file. cues: when each part of the line is heard, in
// seconds from the start of the shot. Captions follow the cues while the caption still reads as the spoken line.
export type Shot = { fx?: import("./effects").Effects; sourceStart?:number; sourceGain?:number; moving?: boolean; heard?: number; view?: import("./ugc").View; originalFallback?: boolean; blob?: string; seconds: number; words: string; line?: string; voice?: string; cues?: { at: number; until?: number; text: string }[] };

// A product video with a voice or music plays to its own timeline: every shot lasts its planned seconds, and the sound
// comes from the voice and music instead of the clips.
export const hasSound = (doc: Doc) => !!doc.music || !!doc.shots?.some((s) => s.voice);

// The caption on screen t seconds into a shot.
export function captionAt(shot: Shot, t: number | undefined): string {
  if (!shot.cues?.length || shot.words !== shot.line) return shot.words;
  if (t === undefined) return shot.words;
  if (shot.heard !== undefined && t > shot.heard + 0.1) return "";
  let text = "";
  for (const c of shot.cues) if (c.at <= t && t < (c.until ?? Infinity)) text = c.text;
  return text;
}

// Splits a spoken line into short captions of a few words, each shown from when its first word is heard.
export function cuesOf(words: { text: string; start: number }[], most = 4): { at: number; text: string }[] {
  const cues: { at: number; text: string }[] = [];
  let group: typeof words = [];
  const flush = () => {
    if (group.length) cues.push({ at: Math.round(group[0].start * 100) / 100, text: group.map((w) => w.text).join(" ") });
    group = [];
  };
  for (const w of words) {
    group.push(w);
    if (group.length >= most || (group.length >= 2 && /[.,!?;:।]$/.test(w.text))) flush();
  }
  flush();
  return cues;
}
export const endsWithCard = (doc: Doc) => doc.media?.kind === "video" && doc.ending !== false;
export const asEndCard = (doc: Doc): Doc => ({
  ...doc, layout: "end", nudge: {}, crop: {},
  texts: doc.texts.filter(t => t.role !== "name" || !doc.texts.some(h => h.role === "headline" && h.text.trim().toLowerCase() === t.text.trim().toLowerCase())),
});

export const roleNames: Record<Role, string> = {
  name: "Business name", headline: "Headline", detail: "Details", cta: "Button", extra: "Text", price: "Price", was: "Old price", badge: "Offer",
};
export const still: Nudge = { dx: 0, dy: 0, scale: 1 };
export const centred: Crop = { x: 50, y: 50, zoom: 1 };
export const heightOf = (size: Size) => imageSizes.find((s) => s.id === size)!.h;

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export function lightness(hex: string) {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const v = channel(hex, i) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string) => {
  const [x, y] = [lightness(a), lightness(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
export const readableOn = (hex: string) => (lightness(hex) > 0.3 ? "#161616" : "#ffffff");
// Mixes two colours. by = 0 gives a, 1 gives b.
export const mix = (a: string, b: string, by: number) =>
  "#" + [0, 1, 2].map((i) => Math.round(channel(a, i) * (1 - by) + channel(b, i) * by).toString(16).padStart(2, "0")).join("");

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
  strike?: boolean;
  alpha?: number;
};
export type Shape = { x: number; y: number; w: number; h: number; fill: string; r?: number };
export type Plan = {
  separatePhoto?: boolean;
  h: number;
  // Where in the photo's frame the subject should sit, from 0 to 1.
  aim?: { x: number; y: number };
  ground: string;
  // Flat shapes drawn over the ground and under the photo, such as a floor or a colour block.
  shapes: Shape[];
  photo: { x: number; y: number; w: number; h: number; r?: number };
  // Shapes drawn over the photo and under the words, such as a caption card.
  over: Shape[];
  // Where the colour behind the words is solid, and where it has faded out. Fades up from the bottom, or down from the top.
  fades: { solid: number; clear: number; color: string; strength?: number }[];
  logo: Box | null;
  boxes: Box[];
  // Problems a person should know about before posting, such as words running off the edge.
  warnings: string[];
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
  if(text.includes("\n")) return lines;
  // Rebalance adjacent lines from the bottom up to avoid a stranded word.
  for(let end=lines.length;end>1;end--) {
    const pair=balance(pen,lines.slice(end-2,end),max);
    lines.splice(end-2,2,...pair);
  }
  return lines;
}

// The caption on one shot of a product video: big, centred, above the bottom area that Stories and Reels cover.
export function captionBox(pen: Pen, doc: Doc, size: Size, text: string): Box | null {
  const words = text.trim();
  if (!words) return null;
  const h = heightOf(size);
  const font: Font = doc.font === "serif" ? "serif" : doc.font;
  const weight = font === "serif" ? 600 : 700;
  let px = size === "1:1" ? 6.4 : 7.4;
  let lines: string[] = [];
  for (; px > 4; px *= 0.92) {
    pen.font = fontCss(font, weight, px * 10);
    lines = wrap(pen, words, 80 * 10);
    if (lines.length <= 2) break;
  }
  pen.font = fontCss(font, weight, px * 10);
  const w = Math.min(84, Math.max(...lines.map((l) => pen.measureText(l).width)) / 10 + 2);
  const lead = 1.12;
  const boxH = px * lead * lines.length;
  const y = (size === "9:16" ? h - 17 - 14 : h * 0.72) - boxH;
  return { id: "caption", x: (100 - w) / 2, y, w, h: boxH, px, lead, lines, font, weight, color: "#ffffff", align: "center" };
}

// Evens out a headline's lines, so the last line isn't a single short word.
function balance(pen: Pen, lines: string[], max: number): string[] {
  if (lines.length !== 2) return lines;
  const words = `${lines[0]} ${lines[1]}`.split(" ");
  let best = lines;
  let worst = Math.abs(pen.measureText(lines[0]).width - pen.measureText(lines[1]).width);
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const [wa, wb] = [pen.measureText(a).width, pen.measureText(b).width];
    if (wa > max || wb > max || wa < wb * 0.7) continue;
    if (Math.abs(wa - wb) < worst) {
      worst = Math.abs(wa - wb);
      best = [a, b];
    }
  }
  return best;
}

// The crop in use: the one the person chose, or one that keeps the subject in view.
export function cropOf(frame: { w: number; h: number }, shape: number, crop: Crop | undefined, focus: Focus | undefined, aim = { x: 0.5, y: 0.5 }): Crop {
  if (crop || !focus) return crop ?? centred;
  const fit = Math.max(frame.w / shape, frame.h);
  const [w, h] = [shape * fit, fit];
  const spare = (extra: number, at: number, want: number) => (extra > 0.01 ? Math.min(100, Math.max(0, ((at - want) / extra) * 100)) : 50);
  return {
    x: spare(w - frame.w, ((focus.x + focus.w / 2) / 100) * w, frame.w * aim.x),
    y: spare(h - frame.h, ((focus.y + focus.h / 2) / 100) * h, frame.h * aim.y),
    zoom: 1,
  };
}
// Model-only artwork includes edge-to-edge copy.
export function fitArtwork(doc:Doc,size:Size) {
  return doc.layout==="overlay" && doc.fullArtwork &&
    doc.media?.kind==="image" && !doc.crop[size];
}

export function artworkBounds(width:number,height:number,ratio:number) {
  const w=Math.min(width,height*ratio), h=Math.min(height,width/ratio);
  return {x:(width-w)/2,y:(height-h)/2,w,h};
}

// Where a photo lands when it covers a frame.
export function coverOf(frame: { x: number; y: number; w: number; h: number }, shape: number, crop: Crop | undefined, focus: Focus | undefined, aim?: { x: number; y: number }) {
  const c = cropOf(frame, shape, crop, focus, aim);
  const fit = Math.max(frame.w / shape, frame.h) * c.zoom;
  const [w, h] = [shape * fit, fit];
  return { x: frame.x - (w - frame.w) * (c.x / 100), y: frame.y - (h - frame.h) * (c.y / 100), w, h };
}

const PAD = 6;
// Where the photo sits on a Story or Reel end card. AI clips are asked to end on exactly this frame.
export const endPhoto = (size: Size) => {
  const w = 46;
  return { x: (100 - w) / 2, y: heightOf(size) * 0.32 - w / 2, w, h: w, r: 3 };
};
type Region = { x: number; w: number; top: number; bottom: number };
type Align = "left" | "center";

// All numbers are in hundredths of the ad's width. photoShape is the photo's width divided by its height.
export function plan(pen: Pen, doc: Doc, size: Size, logoShape: number | null, photoShape?: number): Plan {
  const h = heightOf(size);
  const story = size === "9:16";
  const square = size === "1:1";
  const nudge = (id: string) => doc.nudge[size]?.[id] ?? still;
  const of = (role: Role) => doc.texts.find((t) => t.role === role && t.text.trim());
  // An offer the headline already says isn't shown twice.
  const says = (t: Text | undefined, part: Text | undefined) => !!t && !!part && t.text.toLowerCase().includes(part.text.toLowerCase());
  const warnings: string[] = doc.art?.reviewWarning ? [doc.art.reviewWarning] : [];

  // Colours. The light ground is a pale version of the brand colour, so every design still looks like the brand.
  const main = doc.main;
  const on = doc.on;
  const light = mix(main, "#ffffff", lightness(main) > 0.5 ? 0.55 : 0.9);
  const lightInk = contrast(main, light) >= 4.5 ? main : "#161616";
  const L = doc.layout;
  const onLight = L === "frame" || L === "poster";
  const ground = onLight ? light : main;
  const ink = onLight ? lightInk : on;
  const tint = (c: Tint | undefined, fallback: string) => (c === "main" ? main : c === "on" ? on : (c ?? fallback));

  // Stories and Reels cover the top and bottom with their own buttons, so words keep clear of them.
  const T = story ? 14 : PAD;
  const B = story ? 17 : PAD;
  const wide = 100 - PAD * 2;

  const set = (t: Text, base: number, max: number, most: number, color: string, opts: { font?: Font; weight?: number } = {}): Box => {
    const { scale } = nudge(t.id);
    const deva = hindi.test(t.text);
    const big = t.role === "headline" || t.role === "badge";
    // The brand's font only for big words. Small text stays in the plain one so it can be read.
    const font = t.font ?? opts.font ?? (big ? doc.font : "sans");
    const weight = opts.weight ?? (big ? (font === "serif" ? 500 : 600) : t.role === "price" ? 650 : t.role === "name" || t.role === "cta" ? 600 : 450);
    const lead = deva ? 1.24 : big ? (font === "serif" ? 0.98 : 1.02) : 1.18;
    let px = base * scale;
    for (;;) {
      pen.font = fontCss(font, weight, px * 10);
      const lines = wrap(pen, t.text, max * 10);
      const widest = Math.max(...lines.map((l) => pen.measureText(l).width)) / 10;
      if ((lines.length <= most && widest <= max) || px < 2.4) {
        if (widest > max + 0.5 || lines.length > most) warnings.push(`The ${roleNames[t.role].toLowerCase()} is too long to fit. Shorten it.`);
        return { id: t.id, x: 0, y: 0, w: Math.min(widest, max), h: lines.length * px * lead, px, lead, lines, font, weight, color: tint(t.color, color), align: t.align ?? "left" };
      }
      px *= 0.95;
    }
  };
  const pill = (t: Text, base: number, max: number, fill: string, text: string): Box => {
    const b = set(t, base, max - base * 2.2, 1, text, { font: "sans", weight: 600 });
    // Main and Words are independent controls. Keep explicit button ink
    // when possible and adjust the fill if both swatches end up identical.
    let ink = tint(t.color, text);
    const opposite = (c:string) => contrast(c,"#000000") > contrast(c,"#ffffff") ? "#000000" : "#ffffff";
    if (contrast(ink,fill)<4.5) {
      if (t.color) fill=opposite(ink);
      else ink=opposite(fill);
    }
    return { ...b, w: b.w + base * 2.6, h: b.px * 1.18 + base * 1.15, color: ink, pill: fill };
  };
  const headBase = (t: Text, scale: number) => {
    const f = t.font ?? doc.font;
    if(doc.art?.integrated && doc.layout==="overlay") {
      const display = hindi.test(t.text) ? 11 : f==="serif" ? 13 : f==="condensed" ? 14 : 11.5;
      return display * scale * (t.text.length>36 ? .86 : t.text.length<16 ? 1.09 : 1);
    }
    return (hindi.test(t.text) ? 12 : f === "serif" ? 16 : f === "condensed" ? 16.5 : 13) * scale;
  };

  // A logo, or the business name in small type.
  let logo: Box | null = null;
  const mark = (color: string, scale = 1): Box | null => {
    if (doc.logo && logoShape) {
      const hgt = Math.min(9, 32/logoShape, Math.sqrt(80 / logoShape)) * nudge("logo").scale * scale;
      logo = { id: "logo", x: 0, y: 0, w: hgt * logoShape, h: hgt, px: 0, lead: 0, lines: [], font: "sans", weight: 0, color: "", align: "left" };
      return logo;
    }
    const name = of("name");
    return name ? set(name, 4.2 * scale, wide, 1, color) : null;
  };

  // Stacks boxes in a region, top down or bottom up. Each entry carries the gap after it.
  const column = (items: [Box | null, number][], r: Region, align: Align, from: "top" | "bottom" | "middle"): number => {
    const list = items.filter((i): i is [Box, number] => !!i[0]);
    const total = list.reduce((sum, [b, g], i) => sum + b.h + (i < list.length - 1 ? g : 0), 0);
    let y = from === "top" ? r.top : from === "bottom" ? r.bottom - total : r.top + (r.bottom - r.top - total) / 2;
    const start = y;
    for (const [b, g] of list) {
      b.y = y;
      b.x = align === "center" ? r.x + (r.w - b.w) / 2 : b.align === "right" ? r.x + r.w - b.w : r.x;
      y += b.h + g;
    }
    if (total > r.bottom - r.top + 0.5) warnings.push("The words don’t all fit. Shorten the headline or details.");
    return from === "bottom" ? start : y;
  };

  // The headline group: business name or logo, offer, headline and details. Shrinks the headline until it fits.
  const headGroup = (r: Region, align: Align, from: "top" | "bottom" | "middle", color: string, opts: { scale?: number; withMark?: boolean; withDetail?: boolean; badgeBig?: boolean } = {}) => {
    const { scale = 1, withMark = true, withDetail = true } = opts;
    const room = r.bottom - r.top;
    let k = scale;
    for (;;) {
      const sub = warnings.length;
      const m = withMark ? mark(color) : null;
      const badge = of("badge");
      const headline = of("headline");
      const detail = withDetail ? of("detail") : undefined;
      const items: [Box | null, number][] = [];
      if (m) items.push([m, square ? 3 : 4]);
      if (badge && !opts.badgeBig && !says(headline, badge)) items.push([set(badge, 5.2 * k, r.w, 1, color, { font: "sans", weight: 650 }), 1.6]);
      if (headline) items.push([set(headline, headBase(headline, k), r.w, square ? 3 : 4, color), 2.6]);
      if (detail) items.push([set(detail, (doc.art?.integrated ? 4.3 : 5) * Math.max(0.85, k), r.w, 2, color), 0]);
      const total = items.reduce((s, [b, g]) => s + (b ? b.h + g : 0), 0);
      if (total <= room || k < 0.56) {
        warnings.length = sub;
        const end = column(items, { ...r, align } as Region, align, from);
        return { boxes: items.map(([b]) => b).filter((b): b is Box => !!b && b !== logo), end, total };
      }
      warnings.length = sub;
      k *= 0.93;
    }
  };

  // The money row: old price struck through, the price, and the button.
  const footGroup = (r: Region, align: Align, color: string, button: { fill: string; text: string }, from: "bottom" | "top" = "bottom", opts: { detail?: boolean; scale?: number; noPrice?: boolean } = {}) => {
    const k = opts.scale ?? (square ? 0.9 : 1);
    const left: [Box, number][] = [];
    const detail = opts.detail ? of("detail") : undefined;
    if (detail) left.push([set(detail, 5 * k, r.w, 2, color), 0.8]);
    const was = of("was");
    if (was) left.push([{ ...set(was, 4.6 * k, r.w, 1, color, { weight: 450 }), strike: true, alpha: 0.72 }, 0.4]);
    const price = of("price");
    if (price && !opts.noPrice) left.push([set(price, 7.6 * k, r.w, 1, color), 0]);
    const cta = of("cta");
    const btn = cta ? pill(cta, 4.5 * k, r.w, button.fill, button.text) : null;
    const stackH = left.reduce((s, [b, g], i) => s + b.h + (i < left.length - 1 ? g : 0), 0);
    const stackW = Math.max(0, ...left.map(([b]) => b.w));
    const boxes: Box[] = [];
    let top: number;
    if (btn && align === "left" && stackW + btn.w + 4 <= r.w && left.length) {
      const tall = Math.max(stackH, btn.h);
      top = from === "bottom" ? r.bottom - tall : r.top;
      let y = top + tall - stackH;
      for (const [b, g] of left) {
        b.x = r.x;
        b.y = y;
        y += b.h + g;
      }
      btn.x = r.x + r.w - btn.w;
      btn.y = top + tall - btn.h;
      boxes.push(...left.map(([b]) => b), btn);
    } else {
      const items: [Box | null, number][] = [...left];
      if (left.length) items[items.length - 1] = [items[items.length - 1][0], 3];
      items.push([btn, 0]);
      top = column(items, r, align, from === "bottom" ? "bottom" : "top");
      if (from === "top") top = r.top;
      boxes.push(...left.map(([b]) => b), ...(btn ? [btn] : []));
    }
    const bottom = Math.max(top, ...boxes.map((b) => b.y + b.h));
    return { boxes, top: Math.min(top, ...boxes.map((b) => b.y)), bottom };
  };

  let photo: Plan["photo"] = { x: 0, y: 0, w: 100, h };
  const shapes: Shape[] = [];
  const over: Shape[] = [];
  const fades: Plan["fades"] = [];
  const boxes: Box[] = [];
  const accent = doc.logo && doc.blendLogo && doc.logoColor;
  const btnMain = accent ? {fill:accent,text:readableOn(accent)} : { fill: on, text: main };
  const btnInk = { fill: lightInk, text: light };
  // Where the subject is, in the ad, once the photo covers a frame. Used to keep words off it.
  let aim: Plan["aim"];
  const subjectIn = (frame: typeof photo) => {
    if (!doc.focus || !photoShape) return null;
    const c = coverOf(frame, photoShape, doc.crop[size], doc.focus, aim);
    const f = doc.focus;
    return { x: c.x + (f.x / 100) * c.w, y: c.y + (f.y / 100) * c.h, w: (f.w / 100) * c.w, h: (f.h / 100) * c.h };
  };

  switch (L) {
    case "overlay":
    case "minimal": {
      // The subject decides whether the words go at the bottom or the top.
      const s = subjectIn(photo);
      const art = L === "overlay" ? doc.art : undefined;
      const up = art ? art.position === "top" : !!s && s.y + s.h / 2 > h * 0.6 && s.y > h * 0.3;
      // The subject sits above the words, or below them.
      aim = { x: 0.5, y: up ? 0.66 : square ? 0.3 : 0.36 };
      const minimal = L === "minimal";
      const r = { x: PAD, w: wide, top: T, bottom: h - B };
      const m = mark(on, minimal ? 0.9 : 1);
      if (m) {
        m.x = m.id==="logo" && art?.logoRight ? 100-PAD-m.w : PAD;
        m.y = up ? h - B - m.h : T;
        if (m !== logo) boxes.push(m);
      }
      const words = up ? { ...r, top: T } : { ...r, bottom: h - B };
      const gap = square ? 3.5 : 4.5;
      let head, foot;
      if (up) {
        // Words at the top read headline first, then the price and button.
        head = headGroup({ ...words, bottom: h * 0.4 }, "left", "top", on, { withMark: false, scale: art?.scale ?? (minimal ? 0.72 : 1) });
        foot = footGroup({ ...words, top: head.end + gap - 2.6 }, "left", on, btnMain, "top");
      } else {
        foot = footGroup(words, "left", on, btnMain, "bottom");
        head = headGroup({ ...words, top: h * 0.4, bottom: foot.top - gap }, "left", "bottom", on, { withMark: false, scale: art?.scale ?? (minimal ? 0.72 : 1) });
      }
      if (art) {
        const group = [...head.boxes, ...foot.boxes];
        for (const b of head.boxes) {
          b.align = art.align;
          b.x = art.align === "center" ? (100-b.w)/2 : art.align === "right" ? 100-PAD-b.w : PAD;
        }
        if (foot.boxes.length) {
          const start = Math.min(...foot.boxes.map(b => b.x));
          const end = Math.max(...foot.boxes.map(b => b.x+b.w));
          const shift = art.align === "center" ? (100-start-end)/2 : art.align === "right" ? 100-PAD-end : 0;
          for (const b of foot.boxes) b.x += shift;
        }
        if (!group.length) break;
      }
      if(art?.logoGrouped && m?.id==="logo") {
        // Lock the mark to the headline grid. Keep price and CTA together.
        const group=[...head.boxes,...foot.boxes];
        m.x=art.align==="center" ? (100-m.w)/2 : art.align==="right" ? 100-PAD-m.w : PAD;
        if(up) {
          m.y=T;
          for(const b of group) b.y+=m.h+3;
        } else if(group.length) m.y=Math.min(...group.map(b=>b.y))-m.h-3;
      }
      boxes.push(...head.boxes, ...foot.boxes);
      if (art?.integrated) break; // New campaigns reserve contrast in the image itself.
      const wordsTop = up ? T : Math.min(foot.top, ...head.boxes.map((b) => b.y));
      const wordsEnd = up ? Math.max(foot.bottom, ...head.boxes.map((b) => b.y + b.h)) : h;
      fades.push(up
        ? { solid: wordsEnd * (minimal ? 0.5 : 0.75), clear: wordsEnd + (minimal ? 10 : 20), color: main }
        : { solid: wordsTop + (h - wordsTop) * (minimal ? 0.5 : 0.3), clear: Math.max(0, wordsTop - (minimal ? 12 : 22)), color: main });
      // A light shade behind the name at the top, so it reads on a pale photo.
      if (m && !up && m !== logo) fades.push({ solid: 0, clear: m.y + m.h + 10, color: main, strength: 0.5 });
      break;
    }
    case "panel": {
      const head = headGroup({ x: PAD, w: wide, top: T, bottom: h * (story ? 0.48 : 0.5) }, "left", "top", on);
      boxes.push(...head.boxes);
      const edge = head.end + (square ? 2 : 3.5) + (story ? 0 : 0);
      photo = { x: 0, y: edge, w: 100, h: h - edge };
      shapes.push({ x: 0, y: 0, w: 100, h: edge + 0.2, fill: main });
      const foot = footGroup({ x: PAD, w: wide, top: edge + 4, bottom: h - B }, "left", on, btnMain, "bottom");
      boxes.push(...foot.boxes);
      if (foot.boxes.some((b) => !b.pill)) fades.push({ solid: foot.top + (h - foot.top) * 0.35, clear: Math.max(edge, foot.top - 16), color: main });
      break;
    }
    case "frame": {
      const ph = (square ? 0.46 : story ? 0.5 : 0.54) * h;
      photo = { x: PAD, y: T, w: wide, h: ph, r: 2.4 };
      const foot = footGroup({ x: PAD, w: wide, top: T + ph + 4, bottom: h - B }, "left", lightInk, btnInk, "bottom", { detail: true });
      const head = headGroup({ x: PAD, w: wide, top: T + ph + (square ? 4 : 5), bottom: foot.top - 3 }, "left", "top", lightInk, { withMark: false, withDetail: false });
      boxes.push(...head.boxes, ...foot.boxes);
      break;
    }
    case "split": {
      if (story) {
        const ph = h * 0.52;
        photo = { x: 0, y: 0, w: 100, h: ph };
        const foot = footGroup({ x: PAD, w: wide, top: ph + 4, bottom: h - B }, "left", on, btnMain, "bottom");
        const head = headGroup({ x: PAD, w: wide, top: ph + 6, bottom: foot.top - 4 }, "left", "top", on);
        boxes.push(...head.boxes, ...foot.boxes);
      } else {
        const col = 44;
        photo = { x: col + PAD * 0.5, y: 0, w: 100 - col - PAD * 0.5, h };
        const r = { x: PAD, w: col - PAD * 1.5, top: T, bottom: h - B };
        const foot = footGroup(r, "left", on, btnMain, "bottom", { scale: 0.86 });
        const head = headGroup({ ...r, bottom: foot.top - 4 }, "left", "top", on, { scale: 0.78 });
        boxes.push(...head.boxes, ...foot.boxes);
      }
      break;
    }
    case "poster": {
      const m = mark(lightInk);
      const top = m ? (m.y = T, m.x = (100 - m.w) / 2, m !== logo && boxes.push(m), T + m.h + (square ? 2.5 : 4)) : T;
      const foot = footGroup({ x: PAD, w: wide, top: 0, bottom: h - B }, "center", lightInk, btnInk, "bottom", { detail: true, scale: square ? 0.8 : 0.92 });
      const head = headGroup({ x: PAD + 4, w: wide - 8, top, bottom: top + h * (square ? 0.22 : 0.26) }, "center", "top", lightInk, { withMark: false, withDetail: false, scale: square ? 0.62 : 0.8 });
      for (const b of head.boxes) b.align = "center";
      boxes.push(...head.boxes, ...foot.boxes);
      const y = head.end + (square ? 2 : 3);
      const room = foot.top - (square ? 3 : 4) - y;
      // An arch for a tall subject, a rounded frame for a wide one such as a car.
      const f = doc.focus;
      const broad = !!f && !!photoShape && (f.w * photoShape) / f.h > 1.25;
      const w = broad ? wide : Math.min(story ? 76 : 62, room * 0.8);
      photo = { x: (100 - w) / 2, y, w, h: room, r: broad ? 2.4 : w / 2 };
      if (room < 18) warnings.push("There’s little room for the photo. Shorten the words.");
      break;
    }
    case "card": {
      aim = { x: 0.5, y: square ? 0.3 : 0.34 };
      const r = { x: PAD * 2, w: 100 - PAD * 4, top: h * 0.35, bottom: h - B - PAD };
      const foot = footGroup(r, "left", on, btnMain, "bottom", { scale: 0.92 });
      const head = headGroup({ ...r, bottom: foot.top - 3.5 }, "left", "bottom", on, { scale: 0.74 });
      boxes.push(...head.boxes, ...foot.boxes);
      const top = Math.min(...head.boxes.map((b) => b.y), ...(logo ? [(logo as Box).y] : [])) - PAD;
      over.push({ x: PAD, y: top, w: wide, h: h - B - top, fill: main, r: 2.4 });
      break;
    }
    case "offer": {
      const big = of("badge") ?? of("price") ?? of("headline");
      const m = mark(on);
      let y = T;
      if (m) {
        m.x = PAD;
        m.y = T;
        if (m !== logo) boxes.push(m);
        y += m.h + (square ? 3 : 4);
      }
      if (big) {
        const b = set(big, (square ? 17 : 20) * (hindi.test(big.text) ? 0.8 : 1), wide, 2, on, { font: doc.font, weight: doc.font === "serif" ? 500 : 650 });
        b.x = PAD;
        b.y = y;
        b.lead = b.font === "serif" ? 0.92 : 0.96;
        b.h = b.lines.length * b.px * b.lead;
        boxes.push(b);
        y += b.h + 2;
      }
      const ph = { x: story ? PAD : 46, y: story ? h * 0.42 : y + 2, w: story ? wide : 54 - PAD, h: 0, r: 2.4 };
      const footR = { x: PAD, w: story ? wide : 36, top: y, bottom: h - B };
      const foot = footGroup(footR, "left", on, btnMain, "bottom", { scale: story ? 1 : 0.88, noPrice: big?.role === "price" });
      // The headline, without the offer the big words already show: "20% off, this week only" reads "This week only".
      const line = of("headline");
      const left = line && big && big !== line && says(line, big) ? line.text.replace(new RegExp(big.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "").replace(/^[\s,.:;!–-]+|[\s,.:;–-]+$/g, "") : line?.text;
      const rest = line && left && big !== line ? [{ ...line, text: left.charAt(0).toUpperCase() + left.slice(1) }] : [];
      if (rest.length) {
        const hb = set(rest[0], story ? 5.6 : 4.6, story ? wide : 36, 3, on, { font: "sans", weight: 500 });
        hb.x = PAD;
        hb.y = y + 1;
        boxes.push(hb);
        y = hb.y + hb.h + 3;
      }
      boxes.push(...foot.boxes);
      if (story) {
        ph.y = y + 3;
        ph.h = foot.top - 5 - ph.y;
      } else ph.h = h - B - ph.y;
      photo = ph;
      break;
    }
    case "end": {
      const m = mark(on, square ? 1.1 : 1.5);
      const items: [Box | null, number][] = [];
      if (doc.media) {
        photo = square ? { x: 38, y: 0, w: 24, h: 24, r: 3 } : story ? endPhoto(size) : { x: 30, y: 0, w: 40, h: 40, r: 3 };
      } else photo = { x: 0, y: 0, w: 0, h: 0 };
      const headline = of("headline");
      if (m) items.push([m, 5]);
      const head = headline ? set(headline, headBase(headline, square ? 0.6 : 0.8), wide - 8, story && doc.media ? 2 : 3, on) : null;
      if (head) head.align = "center";
      items.push([head, 4]);
      const foot = footGroup({ x: PAD, w: wide, top: 0, bottom: h }, "center", on, btnMain, "bottom");
      const footH = foot.bottom - foot.top;
      const list = items.filter((i): i is [Box, number] => !!i[0]);
      const total = (photo.w ? photo.h + 5 : 0) + list.reduce((s, [b, g]) => s + b.h + g, 0) + footH;
      let y = (h - total) / 2;
      if (photo.w) {
        photo.y = y;
        y += photo.h + 5;
      }
      for (const [b, g] of list) {
        b.y = y;
        b.x = (100 - b.w) / 2;
        y += b.h + g;
        if (b !== logo) boxes.push(b);
      }
      const shift = y - foot.top;
      for (const b of foot.boxes) b.y += shift;
      boxes.push(...foot.boxes);
      const words = [...boxes, ...(logo ? [logo as Box] : [])];
      const span = (list: { y: number; h: number }[]) => [Math.min(...list.map((b) => b.y)), Math.max(...list.map((b) => b.y + b.h))];
      if (story && photo.w) {
        // A video's last frame lands on this photo, so it always sits in the same place. The words centre in the space below it.
        const fixed = endPhoto(size);
        const room = [fixed.y + fixed.h + 5, h - B];
        const move = fixed.y - photo.y;
        photo.y = fixed.y;
        for (const b of words) b.y += move;
        const [top, end] = words.length ? span(words) : [0, 0];
        const down = Math.max(0, (room[1] - room[0] - (end - top)) / 2) + room[0] - top;
        for (const b of words) b.y += down;
      } else {
        // Centre everything, whatever the parts added up to.
        const parts = [...words, ...(photo.w ? [photo as Box] : [])];
        const [top, end] = span(parts);
        const move = (h - (end - top)) / 2 - top;
        for (const b of parts) b.y += move;
      }
      break;
    }
  }

  for (const t of doc.texts) {
    if (t.role !== "extra" || !t.text.trim()) continue;
    const b = set(t, 6, wide, 6, ink);
    boxes.push({ ...b, x: (100 - b.w) / 2, y: h * 0.3 });
  }
  const all: Box[] = logo ? [...boxes, logo] : boxes;
  for (const b of all) {
    const n = nudge(b.id);
    b.x += n.dx;
    b.y += n.dy;
  }

  // Checks before anyone posts it.
  for (const b of all) {
    if (b.x < -0.5 || b.y < -0.5 || b.x + b.w > 100.5 || b.y + b.h > h + 0.5) warnings.push(`The ${b.id === "logo" ? "logo" : roleNames[doc.texts.find((t) => t.id === b.id)?.role ?? "extra"].toLowerCase()} runs off the edge.`);
  }
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, c] = [all[i], all[j]];
      if (a.x < c.x + c.w - 0.5 && c.x < a.x + a.w - 0.5 && a.y < c.y + c.h - 0.5 && c.y < a.y + a.h - 0.5) warnings.push("Two pieces of text overlap. Drag one, or shorten the words.");
    }
  if (story && all.some((b) => b.y < 12 || b.y + b.h > h - 14)) warnings.push("Some words sit where Stories and Reels show their own buttons.");
  const s = L === "overlay" || L === "minimal" || L === "card" ? subjectIn(photo) : null;
  if (s && all.some((b) => !b.pill && b.x < s.x + s.w * 0.8 && s.x + s.w * 0.2 < b.x + b.w && b.y < s.y + s.h * 0.75 && s.y + s.h * 0.25 < b.y + b.h))
    warnings.push("Words cover part of the product. Move the photo or the words.");

  let separatePhoto=false;
  const regions=doc.art?.regions;
  if (!fitArtwork(doc,size) && L==="overlay" && regions && photoShape && doc.media?.kind!=="video") {
    const image=coverOf(photo,photoShape,doc.crop[size],doc.focus,aim);
    if (!regions.length || obstructs(regions,image,photo,all)) {
      if (doc.art?.guard && !doc.crop[size] && !doc.nudge[size] && !of("extra")) {
        // Keep a logo in its own corner if possible. Reserve a row next to
        // the copy when the whole photo must be shown separately.
        const badge=all.find(b=>b.id==="logo");
        if(badge && !doc.art.logoGrouped && regions.length) {
          const initial=badge.x;
          badge.x=initial===PAD ? 100-PAD-badge.w : PAD;
          if(!obstructs(regions,image,photo,all))
            return {separatePhoto,h,aim,ground,shapes,photo,over,fades,logo,boxes,warnings:[...new Set(warnings)]};
          badge.x=initial;
        }
        // When no overlay fits, reserve a separate image area. Contain the
        // entire product rather than shrinking or masking the label with copy.
        const up=doc.art.position==="top";
        const previousY=badge?.y;
        if(badge && !boxes.length) badge.y=up ? T : h-B-badge.h;
        if(badge && boxes.length && !doc.art.logoGrouped) {
          badge.y=up ? Math.max(...boxes.map(b=>b.y+b.h))+2 : Math.min(...boxes.map(b=>b.y))-2-badge.h;
        }
        const edge=up ? Math.max(0,...all.map(b=>b.y+b.h))+3 : Math.min(h,...all.map(b=>b.y))-3;
        const room=up ? h-edge : edge;
        if (room>=h*.23) {
          separatePhoto=true;
          photo={x:0,y:up ? edge : 0,w:100,h:room};
          if(!regions.length) warnings.push("Product bounds unavailable. Check the full photo before export.");
        } else {
          if(badge && previousY!==undefined) badge.y=previousY;
          warnings.push("Too much copy to protect the product. Shorten the text.");
        }
      } else warnings.push("Check the product and face before export. The crop or text may cover them.");
    }
  }
  return { separatePhoto, h, aim, ground, shapes, photo: { ...photo, h: Math.max(photo.h, 0) }, over, fades, logo, boxes, warnings: [...new Set(warnings)] };
}

// ---- Facts the person typed

// Reads prices and an offer out of the details someone typed, such as "Was ₹3,499, now ₹2,799". Only their own numbers are used.
const MONEY = /(from\s+|starting\s+(?:at\s+)?|starts\s+at\s+)?(?:(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(?:₹|rs\b|rupees))/gi;
export function readFacts(detail: string): { price: string; was: string; badge: string; note: string } {
  const found: { text: string; value: number }[] = [];
  let note = detail;
  for (const m of detail.matchAll(MONEY)) {
    const value = Number((m[2] ?? m[3]).replace(/,/g, ""));
    if (!value) continue;
    // "From ₹1,500" keeps its "From", because without it the price would say something else.
    found.push({ text: `${m[1] ? "From " : ""}₹${value.toLocaleString("en-IN")}`, value });
    note = note.replace(m[0], " ");
  }
  const off = detail.match(/(\d{1,2})\s*%\s*(off|discount|छूट)?/i);
  let badge = "";
  if (off) {
    badge = `${off[1]}% off`;
    note = note.replace(off[0], " ");
  }
  let price = "";
  let was = "";
  if (found.length >= 2) {
    const [lo, hi] = [found[0], found[1]].sort((a, b) => a.value - b.value);
    price = lo.text;
    was = hi.text;
    // A percentage from their own two prices, rounded down so it never says more than it is.
    if (!badge && hi.value > lo.value) badge = `${Math.floor(((hi.value - lo.value) / hi.value) * 100)}% off`;
  } else if (found.length === 1) price = found[0].text;
  note = note.replace(/\b(was|now|only|just|at|price|mrp)\b[:\s]*/gi, " ").replace(/\(\s*\)/g, " ").replace(/\s*[,;|/-]\s*(?=[,;|/-]|$)/g, "").replace(/^[\s,;|/-]+|[\s,;|/-]+$/g, "").replace(/\s{2,}/g, " ").trim();
  if (!found.length && !off) note = detail.trim();
  return { price, was, badge: badge === "0% off" ? "" : badge, note };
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
  focus?: Focus;
};
export const newDoc = ({ name, headline, detail, cta, focus, ...look }: NewAd): Doc => {
  const facts = readFacts(detail);
  return {
    ...look,
    ...(focus && { focus }),
    texts: [
      { id: "name", role: "name", text: name },
      { id: "badge", role: "badge", text: facts.badge },
      { id: "headline", role: "headline", text: headline },
      { id: "detail", role: "detail", text: facts.note },
      { id: "was", role: "was", text: facts.was },
      { id: "price", role: "price", text: facts.price },
      { id: "cta", role: "cta", text: cta },
    ],
    nudge: {},
    crop: {},
  };
};

export function fillLine(line: string, subject: string, lang: Lang) {
  const typed = subject.trim();
  const name = typed || { en: "product", hinglish: "product", hi: "प्रोडक्ट" }[lang];
  const text = line.replace("{x}", () => name);
  return line.startsWith("{x}") && !typed ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
