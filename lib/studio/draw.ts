import { protectedFrame } from "./protection";
// Draws an ad on a canvas. The editor, the library and the downloaded files all use this one function,
// so what people see is what they get.
import { fitArtwork, artworkBounds, asEndCard, captionBox, contrast, coverOf, fontCss, plan, type Box, type Doc, type Pen, type Plan, type Shape, type Size } from "./doc";

export type Picture = { source: CanvasImageSource; w: number; h: number };
export type Assets = { inserts?: (Picture | null)[]; product?: Picture | null; media: Picture | null; logo: Picture | null };
let backdrop: HTMLCanvasElement | undefined;
export const MOTION_SECONDS = 6;
// How long a video's end card shows, and how long the clip takes to fade into it.
export const END_SECONDS = 3;
export const END_FADE = 0.5;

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

function shape(pen: Pen, r: { x: number; y: number; w: number; h: number; r?: number }) {
  pen.beginPath();
  if (r.r) pen.roundRect(r.x, r.y, r.w, r.h, Math.min(r.r, r.w / 2, r.h / 2));
  else pen.rect(r.x, r.y, r.w, r.h);
}
const fill = (pen: Pen, list: Shape[]) => {
  for (const s of list) {
    pen.fillStyle = s.fill;
    shape(pen, s);
    pen.fill();
  }
};

const ease = (n: number) => 1 - (1 - Math.min(1, Math.max(0, n))) ** 3;
const withAlpha = (hex: string, a: number) => hex + Math.round(a * 255).toString(16).padStart(2, "0");

// time is in seconds. Leave it out for a finished, still ad.
// caption: a product video shot's caption. It is shown in place of the design's own words, which wait for the end card.
export function draw(pen: Pen, width: number, doc: Doc, size: Size, assets: Assets, opts: { index?: number; time?: number; hide?: string; zoom?: boolean; layer?: "base" | "words"; caption?: string } = {}): Plan {
  const { time, hide, layer } = opts;
  if (doc.sequence && opts.zoom && time !== undefined && assets.media && !doc.shots) {
    const beat = time < 2 ? 0 : time < 4 || doc.ending === false ? 1 : 2;
    const still = { ...doc, sequence: false };
    const detail = doc.texts.find(t => t.role === "detail")?.text.trim();
    const scene: Doc = beat === 2 ? asEndCard(still) : beat === 1 ? {
      ...still, layout: doc.layout === "split" ? "panel" : "split", nudge: {}, crop: {},
      texts: doc.texts.filter(t => t.role !== "cta" && t.role !== "detail")
        .map(t => t.role === "headline" && detail ? {...t, text:detail} : t),
    } : { ...still, texts: still.texts.filter(t => t.role !== "cta" && t.role !== "detail") };
    return draw(pen,width,scene,size,assets,{...opts,time:time-beat*2});
  }
  const unit = width / 100;
  const insert = opts.index === undefined ? null : assets.inserts?.[opts.index];
  const media = insert || assets.media;
  const p = plan(pen, doc, size, assets.logo ? assets.logo.w / assets.logo.h : null, media ? media.w / media.h : undefined);
  pen.setTransform(unit, 0, 0, unit, 0, 0);
  // A shot shows the whole clip: the design's own shades wait for the end card with its words.
  if (layer !== "words" && media && opts.caption !== undefined && (doc.handsOn || doc.importedDemo)) {
    // Fit the entire shot, keeping the same framing across caption changes and export sizes.
    const scale = Math.min(100 / media.w, p.h / media.h);
    const w = media.w * scale, h = media.h * scale;
    if (w < 99.99 || h < p.h - 0.01) {
      // Sample a tiny backdrop for mismatched aspect ratios without cropping the foreground.
      const bg = backdrop ??= document.createElement("canvas");
      if (bg.width !== 12) { bg.width = 12; bg.height = 16; }
      bg.getContext("2d")!.drawImage(media.source, 0, 0, 12, 16);
      pen.drawImage(bg, 0, 0, 100, p.h + 1);
      pen.fillStyle = "rgba(0,0,0,.52)";
      pen.fillRect(0, 0, 100, p.h + 1);
    }
    pen.drawImage(media.source, (100 - w) / 2, (p.h - h) * 0.38, w, h);
  } else if (layer !== "words" && insert) {
    // Keep the whole verified raster above the caption area, including on square exports.
    const progress = Math.min(1, (time ?? 0) / (doc.shots?.[opts.index!]?.seconds || 7));
    const w = 87 + progress * 8;
    const h = p.h * (size === "9:16" ? 0.64 : 0.48) + progress * 3;
    pen.fillStyle = doc.main;
    pen.fillRect(0, 0, 100, p.h + 1);
    productPhoto(pen, insert, { x: (100 - w) / 2, y: 3 + (1 - progress) * 2, w, h });
  } else if (layer !== "words") base(pen, opts.caption === undefined ? p : { ...p, fades: [] }, doc, size, media, time, opts.zoom);
  if (!insert && !doc.shots?.[opts.index ?? 0]?.moving && layer !== "words" && opts.caption !== undefined && !doc.handsOn && doc.productOverlay && assets.product && media !== assets.product) {
    const side = size === "9:16" ? 38 : 25;
    productPhoto(pen, assets.product, { x: 5, y: (size === "9:16" ? 122 : p.h * 0.48) - side, w: side, h: side });
  }
  if (opts.index && time !== undefined && time < 0.14 && layer !== "words" && !doc.handsOn && !doc.importedDemo) {
    pen.save();
    pen.globalAlpha *= 0.5 * (1 - ease(time / 0.14));
    pen.fillStyle = doc.main;
    pen.fillRect(0,0,100,p.h);
    pen.restore();
  }
  if (layer !== "base" && opts.caption !== undefined) {
    const box = captionBox(pen, doc, size, opts.caption);
    if (box) {
      if (doc.handsOn || doc.importedDemo) box.y = p.h - (size === "9:16" ? 26 : 6) - box.h;
      const n = time === undefined || doc.shots?.[opts.index ?? 0]?.cues?.length ? 1 : ease(time / 0.12);
      pen.save();
      pen.globalAlpha *= n;
      // A soft shade under the caption, so it reads on a bright shot.
      const g = pen.createLinearGradient(0, box.y - 14, 0, box.y + box.h + 10);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(0,0,0,0.72)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      pen.fillStyle = g;
      pen.fillRect(0, box.y - 14, 100, box.h + 24);
      pen.translate(0, (1 - n) * 2);
      pen.shadowColor = "rgba(0,0,0,0.55)";
      pen.shadowBlur = unit * 1.6;
      pen.shadowOffsetY = unit * 0.3;
      words(pen, box);
      pen.restore();
    }
  } else if (layer !== "base") {
    const enter = (i: number, paint: () => void) => {
      if (time === undefined) return paint();
      const n = ease((time - 0.25 - i * 0.18) / 0.7);
      if (n <= 0) return;
      pen.save();
      pen.globalAlpha *= n;
      pen.translate(0, (1 - n) * 3);
      paint();
      pen.restore();
    };
    if (p.logo && assets.logo) {
      const { x, y, w, h } = p.logo;
      enter(0, () => {
        pen.save();
        if(doc.layout==="overlay" && doc.art?.logoPlate) {
          pen.fillStyle=doc.art.logoPlate;
          pen.beginPath();
          pen.roundRect(x-1.4,y-1,w+2.8,h+2,1);
          pen.fill();
        } else if(doc.blendLogo && doc.logoColor) {
          // Keep the original pixels, including transparency. Tint only the halo.
          pen.shadowColor=doc.logoColor+"88";
          pen.shadowBlur=unit*.7;
          pen.shadowOffsetY=unit*.16;
        }
        pen.drawImage(assets.logo!.source,x,y,w,h);
        pen.restore();
      });
    }
    p.boxes.forEach((b, i) => b.id !== hide && enter(i + (p.logo ? 1 : 0), () => {
      if (doc.layout==="overlay" && doc.art?.protect?.includes(b.id) && !b.pill) {
        pen.fillStyle = contrast(b.color,"#000000") > contrast(b.color,"#ffffff") ? "#000000" : "#ffffff";
        pen.fillRect(b.x-.7,b.y-.25,b.w+1.4,b.h+.5);
      }
      words(pen,b);
    }));
  }

  pen.setTransform(1, 0, 0, 1, 0, 0);
  return p;
}

// The ground, shapes, photo and fades: everything under the words.
function base(pen: Pen, p: Plan, doc: Doc, size: Size, media: Picture | null, time: number | undefined, zoom: boolean | undefined) {
  pen.fillStyle = p.ground;
  pen.fillRect(0, 0, 100, p.h + 1);
  fill(pen, p.shapes);

  if (p.photo.w > 0 && p.photo.h > 0) {
    pen.save();
    if (!p.separatePhoto) {
      shape(pen,p.photo);
      pen.clip();
    }
    if (media && fitArtwork(doc,size)) {
      const {x,y,w,h}=artworkBounds(100,p.h,media.w/media.h);
      // Extend only the outermost pixels. The original stays legible at its
      // native proportions, including when the saved size changes.
      if (y>0.001) {
        pen.drawImage(media.source,0,0,media.w,1,0,0,100,y+.05);
        pen.drawImage(media.source,0,media.h-1,media.w,1,0,y+h-.05,100,y+.05);
      }
      if (x>0.001) {
        pen.drawImage(media.source,0,0,1,media.h,0,0,x+.05,p.h);
        pen.drawImage(media.source,media.w-1,0,1,media.h,x+w-.05,0,x+.05,p.h);
      }
      pen.drawImage(media.source,x,y,w,h);
    } else if (media && p.separatePhoto) {
      const clear={x:3,y:p.photo.y+3,w:94,h:p.photo.h-6};
      const {x,y,w,h}=protectedFrame(clear,doc.art?.regions ?? [],media.w/media.h,p.h);
      // Continue the atmosphere through the bleed without duplicating a
      // product or distorting its print. Fade the edges into the art colour.
      const bleed=(vertical:boolean,start:number,end:number)=>{
        if(end<=start) return;
        const extent=end-start;
        const fade=pen.createLinearGradient(0,0,vertical?0:extent,vertical?extent:0);
        fade.addColorStop(0,withAlpha(p.ground,.12));
        fade.addColorStop(1,withAlpha(p.ground,.96));
        pen.save();
        if(vertical) pen.translate(x,start);
        else pen.translate(start,0);
        const last=start>0;
        if(!last) {
          pen.translate(vertical?0:end-start,vertical?end-start:0);
          pen.scale(vertical?1:-1,vertical?-1:1);
        }
        if(vertical) pen.drawImage(media.source,0,last?media.h-1:0,media.w,1,0,0,w,end-start);
        else pen.drawImage(media.source,last?media.w-1:0,0,1,media.h,0,y,end-start,h);
        pen.fillStyle=fade;
        pen.fillRect(0,0,vertical?w:end-start,vertical?end-start:p.h);
        pen.restore();
      };
      bleed(true,0,y);
      bleed(true,y+h,p.h);
      bleed(false,0,x);
      bleed(false,x+w,100);
      pen.drawImage(media.source,x,y,w,h);
    } else if (media && ((doc.productOverlay && doc.layout === "end") || (doc.protectPack && !doc.crop[size] && ["frame","panel","card","split","poster","end"].includes(doc.layout)))) {
      const inset = zoom && time !== undefined ? 3 * (1 - ease(time/2)) : 0;
      productPhoto(pen, media, {x:p.photo.x+inset,y:p.photo.y+inset,w:p.photo.w-2*inset,h:p.photo.h-2*inset});
    } else if (media) {
      const push = time !== undefined && zoom ? 1.14 - 0.14 * Math.min(1, time / MOTION_SECONDS) : 1;
      const c = coverOf(p.photo, media.w / media.h, doc.crop[size], doc.focus, p.aim);
      const cx = p.photo.x + p.photo.w / 2;
      const cy = p.photo.y + p.photo.h / 2;
      pen.drawImage(media.source, cx + (c.x - cx) * push, cy + (c.y - cy) * push, c.w * push, c.h * push);
    } else {
      pen.fillStyle = "#8a8a8a";
      pen.globalAlpha *= 0.35;
      pen.fillRect(p.photo.x, p.photo.y, p.photo.w, p.photo.h);
    }
    pen.restore();
  }
  for (const { solid, clear, color, strength = 1 } of p.fades) {
    const g = pen.createLinearGradient(0, clear, 0, solid);
    // Eased stops, so no hard edge shows where the fade begins.
    for (const [at, a] of [[0, 0], [0.3, 0.16], [0.6, 0.62], [0.82, 0.93], [1, 1]]) g.addColorStop(at, withAlpha(color, a * strength));
    pen.fillStyle = g;
    const [y0, y1] = solid > clear ? [clear, p.h + 1] : [0, clear];
    pen.fillRect(0, y0, 100, y1 - y0);
  }
  fill(pen, p.over);
}

function productPhoto(pen: Pen, photo: Picture, box: { x: number; y: number; w: number; h: number }) {
  const scale = Math.min((box.w - 3) / photo.w, (box.h - 3) / photo.h);
  const w = scale * photo.w, h = scale * photo.h;
  pen.save();
  shape(pen, { ...box, r: 2 });
  pen.fillStyle = "#fff";
  pen.fill();
  pen.drawImage(photo.source, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  pen.restore();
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
  const was = pen.globalAlpha;
  if (b.alpha !== undefined) pen.globalAlpha = was * b.alpha;
  b.lines.forEach((l, i) => {
    const base = start + line * i + line / 2 + b.px * 0.33;
    pen.fillText(l, x, base);
    if (b.strike) {
      const w = pen.measureText(l).width;
      const from = b.align === "center" ? x - w / 2 : b.align === "right" ? x - w : x;
      pen.fillRect(from, base - b.px * 0.3, w, Math.max(0.25, b.px * 0.07));
    }
  });
  pen.globalAlpha = was;
}
