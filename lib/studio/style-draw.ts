// Paints one frame of a video in an edit style. Like draw.ts, numbers are hundredths of the video's width.
// The designs are our own, drawn in code, so there are no stock files to license.
import { fontCss, heightOf, lightness, mix, readableOn, type Doc, type Font, type Shot, type Size } from "./doc";
import { popAge } from "./effects";
import { accentOf, beatAt, beatsOf, shout, styleOf, type Beat } from "./edit-style";
import type { Cut } from "./cutout";

type Pen = CanvasRenderingContext2D;
type Canvas = HTMLCanvasElement;
const canvasOf = (w: number, h: number): Canvas => Object.assign(document.createElement("canvas"), { width: w, height: h });
const ease = (n: number) => 1 - (1 - Math.min(1, Math.max(0, n))) ** 3;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const TAU = Math.PI * 2;
const alpha = (hex: string, a: number) => hex + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, "0");
// The same "random" numbers on every frame, so drawn textures stay still.
const noise = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

type Now = { beat: Beat; index: number; age: number } | null;
type Scene = {
  pen: Pen; unit: number; h: number; t: number; accent: string; now: Now; past: Beat[];
  // The clip, and the person cut out of it with their mask. Both fill the whole frame.
  clip: Canvas; person: Canvas | null; mask: Canvas | null;
  head: { x: number; top: number; left: boolean; right: boolean } | null;
  // Where the person is painted: scaled up from the bottom edge.
  fit: { s: number; x: number };
  safeTop: number; line: number; shotSeconds: number;
  // A pop-up card has the top of the frame right now.
  taken: boolean;
};

// ---- Words

type Face = { font: Font; weight: number; italic?: boolean };
const face = (f: Face, px: number) => (f.italic ? "italic " : "") + fontCss(f.font, f.weight, px);
function widthOf(pen: Pen, text: string, f: Face, px: number) {
  pen.font = face(f, 100);
  return (pen.measureText(text).width / 100) * px;
}
const fitPx = (pen: Pen, text: string, f: Face, room: number, most: number) => Math.min(most, (room / Math.max(1, widthOf(pen, text, f, 100))) * 100);
function write(pen: Pen, text: string, x: number, y: number, f: Face, px: number, color: string | CanvasGradient, align: CanvasTextAlign = "center") {
  pen.font = face(f, px);
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = "alphabetic";
  pen.fillText(text, x, y);
}
function shade(s: Scene, blur: number, a = 0.6, color = "#000000") {
  s.pen.shadowColor = alpha(color, a);
  s.pen.shadowBlur = blur * s.unit;
}
const spoken = (b: Beat) => b.words.map((w) => w.text).join(" ");
const strong = (b: Beat) => shout(b.words[b.strong].text);
// The rest of the phrase, read before and after the big word.
const before = (b: Beat) => b.words.slice(0, b.strong).map((w) => w.text).join(" ");
const after = (b: Beat) => b.words.slice(b.strong + 1).map((w) => w.text).join(" ");
// Comes in quickly and leaves just before the next phrase.
const shown = (now: NonNullable<Now>) => Math.min(ease(now.age / 0.22), clamp((now.beat.until - now.beat.at - now.age) / 0.1, 0, 1));
const capital = (f: Face) => (f.font === "serif" ? 0.64 : 0.7);

// The y of a big word behind the head: its lower third tucks behind the hair. null when there is no room above the head.
function behindY(s: Scene, px: number, f: Face, tuck = 0.34): number | null {
  const cap = px * capital(f);
  // A shot with nobody in it is about the product, so the word keeps to the top.
  if (!s.person || !s.head) return s.safeTop + cap;
  const top = s.h - (s.h - s.head.top * s.h) * s.fit.s;
  const y = top + cap * tuck;
  return y - cap < s.safeTop ? (s.safeTop + cap - top < cap * 0.5 ? s.safeTop + cap : null) : Math.min(y, s.h * 0.62);
}

// In front, the word is smaller and low, so it doesn't cover a face or a product held at the chest.
const frontPx = (f: Face) => 11 / capital(f);
const frontY = (s: Scene) => s.line - 7.5;
// The elegant serif has old-style numbers that read as small letters, so numbers use the plain font.
const numeric = (f: Face, text: string): Face => (f.font === "serif" && /\d/.test(text) ? { font: "sans", weight: 750 } : f);

// A caption line where each word lights up as it is said.
function karaoke(s: Scene, opts: { f: Face; px: number; on: string; off: string; box?: string; y?: number; strong?: Face & { color: string }; block?: string }) {
  if (!s.now) return;
  const { pen, now } = s;
  const time = now.beat.at + now.age;
  const gap = opts.px * 0.26;
  const parts = now.beat.words.map((w, i) => {
    const f = numeric(opts.strong && i === now.beat.strong ? opts.strong : opts.f, w.text);
    // The serif looks smaller than the other fonts at the same size.
    const k = f.font === "serif" ? 1.22 : 1;
    return { text: w.text, f, k, w: widthOf(pen, w.text, f, opts.px * k), said: time >= w.start, i };
  });
  const rows: (typeof parts)[] = [[]];
  let run = 0;
  for (const p of parts) {
    if (run && run + p.w > 80) { rows.push([]); run = 0; }
    rows[rows.length - 1].push(p);
    run += p.w + gap;
  }
  const lead = opts.px * 1.22;
  let y = opts.y ?? s.line;
  pen.save();
  pen.globalAlpha *= shown(now);
  for (const row of rows) {
    const total = row.reduce((n, p) => n + p.w, 0) + gap * (row.length - 1);
    const px = Math.min(1, 86 / total) * opts.px;
    const by = px / opts.px;
    let x = 50 - (total * by) / 2;
    if (opts.box) { pen.fillStyle = opts.box; pen.beginPath(); pen.roundRect(x - 2.6, y - px * 0.92, total * by + 5.2, px * 1.28, 1.8); pen.fill(); }
    else shade(s, 1.6, 0.85);
    for (const p of row) {
      if (opts.block && p.i === now.beat.strong && p.said) { pen.save(); pen.fillStyle = opts.block; pen.beginPath(); pen.roundRect(x - 1, y - px * 0.88, p.w * by + 2, px * 1.18, 1.2); pen.fill(); pen.restore(); }
      write(pen, p.text, x, y, p.f, px * p.k, p.said ? (opts.strong && p.i === now.beat.strong ? opts.strong.color : opts.on) : opts.off, "left");
      x += (p.w + gap) * by;
    }
    y += lead;
  }
  pen.restore();
}

// ---- Moments. Each one shows only words that are said; none invents a number, a claim or a screen.

const key = (b: Beat) => strong(b);
const hasNumber = (text: string) => /\p{N}/u.test(text);
const CALL = /^(buy|order|shop|book|try|get|follow|subscribe|join|call|visit|download|click|tap)$/i;
const RISE = /^(grow|grows|grew|growth|increase|increased|sales|revenue|more|up|double|doubled|boost)$/i;
const says = (b: Beat, words: RegExp) => b.words.some((w) => words.test(shout(w.text)));

// A rounded label.
function pill(s: Scene, text: string, cx: number, cy: number, px: number, back: string, ink: string, n = 1) {
  const { pen } = s, f: Face = { font: "sans", weight: 700 };
  const size = fitPx(pen, text, f, 60, px), w = widthOf(pen, text, f, size) + size * 1.4, h = size * 1.8;
  pen.save(); pen.translate(cx, cy); pen.scale(0.7 + 0.3 * n, 0.7 + 0.3 * n); pen.globalAlpha *= n;
  shade(s, 2, 0.35); pen.fillStyle = back; pen.beginPath(); pen.roundRect(-w / 2, -h / 2, w, h, h / 2); pen.fill(); pen.shadowColor = "transparent";
  write(pen, text, 0, size * 0.34, f, size, ink);
  pen.restore();
}
// The last few key words, kept as chips across the top.
function chips(s: Scene) {
  if (!s.now || s.taken) return;
  const words = [...s.past.slice(-2), s.now.beat].map(key);
  const f: Face = { font: "sans", weight: 700 }, px = 3.4;
  const wide = words.map((w) => widthOf(s.pen, w, f, px) + px * 1.4), total = wide.reduce((n, w) => n + w + 2, -2), by = Math.min(1, 88 / total);
  let x = 50 - (total * by) / 2;
  words.forEach((word, i) => {
    const last = i === words.length - 1;
    pill(s, word, x + (wide[i] * by) / 2, s.safeTop - 4 + px, px * by, last ? s.accent : "#ffffff2e", last ? readableOn(s.accent) : "#ffffff", last ? ease(s.now!.age / 0.25) : 1);
    x += (wide[i] + 2) * by;
  });
}
// A glass plate that slides in like a notification, with the phrase on it.
function plate(s: Scene) {
  if (!s.now || s.taken || s.now.index % 3 !== 2) return;
  const { pen, now } = s, n = ease(now.age / 0.35), text = spoken(now.beat), f: Face = { font: "sans", weight: 650 };
  const px = fitPx(pen, text, f, 66, 4.6), x = 8 + (1 - n) * 100, y = s.safeTop - 2;
  pen.save(); pen.globalAlpha = shown(now);
  shade(s, 3, 0.4); pen.fillStyle = "#ffffffeb"; pen.beginPath(); pen.roundRect(x, y, 84, 13, 4); pen.fill(); pen.shadowColor = "transparent";
  pen.fillStyle = s.accent; pen.beginPath(); pen.roundRect(x + 2.5, y + 2.5, 8, 8, 2.2); pen.fill();
  write(pen, key(now.beat).slice(0, 1).toUpperCase(), x + 6.5, y + 8.4, { font: "sans", weight: 800 }, 5, readableOn(s.accent));
  write(pen, text, x + 13, y + 6.5 + px * 0.35, f, px, "#161616", "left");
  pen.restore();
}
// Whether the number in this phrase counts up. The big word then stands aside, so the number is not shown twice.
const counting = (s: Scene) => !!s.now && !s.taken && /^\D*\d+\D*$/u.test(key(s.now.beat));
// A number said out loud, counting up large.
function counter(s: Scene, color: string) {
  if (!s.now || !counting(s)) return false;
  const { pen, now } = s, word = key(now.beat);
  const found = word.match(/^(\D*)(\d+)(\D*)$/u);
  if (!found) return false;
  const [, pre, digits, post] = found, value = Number(digits);
  const text = pre + Math.round(value * ease(now.age / 0.6)) + post, f: Face = { font: "condensed", weight: 600 };
  const px = fitPx(pen, pre + digits + post, f, 80, 38);
  pen.save(); pen.globalAlpha = shown(now); shade(s, 3, 0.6);
  write(pen, text, 50, s.safeTop + px * 0.75, f, px, color);
  pen.restore();
  return true;
}
// A title that takes the frame for a moment between two sentences.
function titleCard(s: Scene, back: string, ink: string) {
  if (!s.now || s.now.index === 0 || s.now.index % 4 !== 0 || s.now.age > 0.85 || says(s.now.beat, CALL)) return;
  const { pen, now, h } = s, n = ease(now.age / 0.2), out = clamp((0.85 - now.age) / 0.15, 0, 1);
  const text = key(now.beat).toUpperCase(), f: Face = { font: "sans", weight: 800 }, px = fitPx(pen, text, f, 84, 26);
  pen.save(); pen.globalAlpha = Math.min(n, out);
  pen.fillStyle = back; pen.fillRect(0, 0, 100, h);
  pen.translate(50, h / 2); pen.scale(1.25 - 0.25 * n, 1.25 - 0.25 * n);
  write(pen, text, 0, px * 0.35, f, px, ink);
  const rest = spoken(now.beat);
  write(pen, rest, 0, px * 0.35 + 9, { font: "serif", weight: 600, italic: true }, fitPx(pen, rest, { font: "serif", weight: 600, italic: true }, 70, 5.4), ink);
  pen.restore();
}
// A button that gets pressed, when the phrase asks the viewer to do something.
function button(s: Scene) {
  if (!s.now || !says(s.now.beat, CALL)) return false;
  const { pen, now } = s, word = shout(now.beat.words.find((w) => CALL.test(shout(w.text)))!.text);
  const press = now.age > 0.55 && now.age < 0.75 ? 0.9 : 1, y = s.line - 13;
  pill(s, word.toUpperCase(), 50, y, 6 * press, s.accent, readableOn(s.accent), ease(now.age / 0.25));
  // The pointer comes in and clicks it.
  const n = ease((now.age - 0.15) / 0.4), x = 62 + (1 - n) * 20, py = y + 2 + (1 - n) * 14;
  pen.save(); pen.globalAlpha = n; shade(s, 1, 0.5); pen.fillStyle = "#ffffff"; pen.strokeStyle = "#111111"; pen.lineWidth = 0.4;
  pen.beginPath(); pen.moveTo(x, py); pen.lineTo(x, py + 8); pen.lineTo(x + 2.2, py + 6); pen.lineTo(x + 3.8, py + 9.4); pen.lineTo(x + 5.4, py + 8.6); pen.lineTo(x + 3.8, py + 5.4); pen.lineTo(x + 6.4, py + 5.2); pen.closePath(); pen.fill(); pen.stroke(); pen.restore();
  return true;
}
// A rising line, only under words about growth or sales. It carries no figures.
function trend(s: Scene) {
  if (!s.now || !says(s.now.beat, RISE)) return;
  const { pen, now } = s, d = ease(now.age / 0.7), y = s.safeTop + 22;
  const at = (k: number) => ({ x: 8 + k * 84, y: y - k * 16 + Math.sin(k * 14) * 2.4 * (1 - k * 0.6) });
  pen.save(); pen.globalAlpha = shown(now); pen.strokeStyle = "#ff3b47"; pen.lineWidth = 1.3; pen.lineCap = "round"; shade(s, 2.5, 0.9, "#ff3b47");
  pen.beginPath(); for (let i = 0; i <= 40 * d; i++) { const p = at(i / 40); if (i) pen.lineTo(p.x, p.y); else pen.moveTo(p.x, p.y); } pen.stroke();
  const tip = at(d); pen.fillStyle = "#ffffff"; pen.beginPath(); pen.arc(tip.x, tip.y, 1.4, 0, TAU); pen.fill();
  pen.restore();
}
// The phrase as a large quotation.
function quote(s: Scene) {
  if (!s.now) return;
  const { pen, now } = s, f: Face = { font: "serif", weight: 600, italic: true }, words = now.beat.words.map((w) => w.text);
  const half = Math.ceil(words.length / 2), rows = [words.slice(0, half).join(" "), words.slice(half).join(" ")].filter(Boolean);
  const px = Math.min(...rows.map((r) => fitPx(pen, r, f, 76, 9)));
  const y = s.line + 2;
  pen.save(); pen.globalAlpha = shown(now); shade(s, 2, 0.8);
  write(pen, "\u201c", 14, y - px * 0.7, f, px * 2.6, s.accent);
  rows.forEach((r, i) => write(pen, r, 50, y + i * px * 1.2, f, px, "#ffffff"));
  pen.restore();
}
// Words that type themselves.
function typed(s: Scene) {
  if (!s.now) return;
  const { pen, now } = s, all = spoken(now.beat), f: Face = { font: "sans", weight: 700 }, px = fitPx(pen, all, f, 80, 6.6);
  const text = all.slice(0, Math.ceil(now.age * 28)), left = 50 - widthOf(pen, all, f, px) / 2;
  pen.save(); pen.globalAlpha = shown(now); shade(s, 1.6, 0.85);
  write(pen, text, left, s.line, f, px, "#ffffff", "left");
  if (Math.floor(s.t * 3) % 2 === 0 || text.length < all.length) { pen.fillStyle = s.accent; pen.fillRect(left + widthOf(pen, text, f, px) + 0.8, s.line - px * 0.8, 0.7, px); }
  pen.restore();
}
// A rubber stamp.
function stamp(s: Scene) {
  if (!s.now || s.taken || s.now.index % 3 !== 2) return;
  const { pen, now } = s, n = ease(now.age / 0.18), f: Face = { font: "condensed", weight: 600 }, text = key(now.beat).toUpperCase(), px = fitPx(pen, text, f, 24, 7);
  pen.save(); pen.globalAlpha = n * shown(now); pen.translate(80, s.line - 20); pen.rotate(-0.22); pen.scale(1.8 - 0.8 * n, 1.8 - 0.8 * n);
  pen.fillStyle = "#fff6df"; pen.beginPath(); pen.arc(0, 0, 15, 0, TAU); pen.fill();
  pen.strokeStyle = "#b3261e"; pen.lineWidth = 1; for (const r of [14, 11.6]) { pen.beginPath(); pen.arc(0, 0, r, 0, TAU); pen.stroke(); }
  write(pen, text, 0, px * 0.35, f, px, "#b3261e");
  pen.restore();
}

// ---- Pictures

function paint(s: Scene, source: Canvas, still = false) {
  const { pen, h } = s;
  const { s: by, x } = still ? { s: 1, x: 50 } : s.fit;
  // A slow push in, and a small kick on each new phrase.
  const kick = s.now ? 0.018 * (1 - ease(s.now.age / 0.45)) : 0;
  const push = (1 + 0.035 * clamp(s.t / Math.max(1, s.shotSeconds), 0, 1) + kick) * by;
  pen.drawImage(source, x - x * push, h - h * push, 100 * push, h * push);
}
function person(s: Scene) { if (s.person) paint(s, s.person); }
function dim(s: Scene, a: number, top = a, color = "#000000") {
  const g = s.pen.createLinearGradient(0, 0, 0, s.h);
  g.addColorStop(0, alpha(color, top)); g.addColorStop(0.55, alpha(color, a)); g.addColorStop(1, alpha(color, a));
  s.pen.fillStyle = g; s.pen.fillRect(0, 0, 100, s.h);
}
// A shade under the captions, in front of the person.
function floor(s: Scene, a = 0.62) {
  const g = s.pen.createLinearGradient(0, s.line - 26, 0, s.h);
  g.addColorStop(0, "#00000000"); g.addColorStop(0.5, alpha("#000000", a)); g.addColorStop(1, alpha("#000000", a * 0.9));
  s.pen.fillStyle = g; s.pen.fillRect(0, s.line - 26, 100, s.h - s.line + 26);
}
function drain(s: Scene, by: number) {
  s.pen.save(); s.pen.globalCompositeOperation = "saturation"; s.pen.fillStyle = alpha("#808080", by); s.pen.fillRect(0, 0, 100, s.h); s.pen.restore();
}
function dots(s: Scene, cx: number, cy: number, r: number, color: string, a: number) {
  const { pen } = s;
  pen.fillStyle = color;
  for (let y = -r; y <= r; y += 1.7) for (let x = -r; x <= r; x += 1.7) {
    const d = Math.hypot(x, y) / r;
    if (d >= 1) continue;
    pen.globalAlpha = a * (1 - d);
    pen.beginPath(); pen.arc(cx + x, cy + y, 0.34 * (1.2 - d), 0, TAU); pen.fill();
  }
  pen.globalAlpha = 1;
}
let grainTile: Canvas | undefined;
function grain(s: Scene, a: number) {
  if (!grainTile) {
    grainTile = canvasOf(256, 256);
    const p = grainTile.getContext("2d")!;
    const d = p.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) { const v = noise(i) > 0.5 ? 255 : 0; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = noise(i + 7e4) * 255; }
    p.putImageData(d, 0, 0);
  }
  const { pen } = s;
  const step = Math.floor(s.t * 12);
  const [ox, oy] = [noise(step) * 30, noise(step + 99) * 30];
  pen.save(); pen.globalAlpha = a; pen.globalCompositeOperation = "overlay";
  for (let y = -oy; y < s.h; y += 30) for (let x = -ox; x < 100; x += 30) pen.drawImage(grainTile, x, y, 30, 30);
  pen.restore();
}
// The whole clip on a card. Notes uses it, and so do the backdrop styles when a shot has nobody in it.
function card(s: Scene, x: number, y: number, w: number, h: number, tilt: number, edge?: string) {
  const { pen } = s;
  pen.save();
  pen.translate(x + w / 2, y + h / 2); pen.rotate(tilt);
  shade(s, 4, 0.35);
  pen.shadowOffsetY = s.unit;
  pen.fillStyle = edge ?? "#ffffff";
  pen.beginPath(); pen.roundRect(-w / 2 - (edge ? 1.4 : 0), -h / 2 - (edge ? 1.4 : 0), w + (edge ? 2.8 : 0), h + (edge ? 2.8 : 0), edge ? 0.6 : 3); pen.fill();
  pen.shadowColor = "transparent";
  pen.beginPath(); pen.roundRect(-w / 2, -h / 2, w, h, edge ? 0.2 : 3); pen.clip();
  const fit = Math.max(w / 100, h / s.h);
  const [cw, ch] = [100 * fit, s.h * fit];
  const fx = clamp((s.head?.x ?? 0.5) * cw - w / 2, 0, cw - w);
  const fy = clamp((s.head ? s.head.top * 0.6 : 0.1) * ch, 0, ch - h);
  pen.drawImage(s.clip, -w / 2 - fx, -h / 2 - fy, cw, ch);
  pen.restore();
}
const standIn = (s: Scene, edge?: string) => { const w = s.h > 140 ? 80 : 56, h = s.h * 0.5; card(s, (100 - w) / 2, s.h * 0.36, w, h, 0, edge); };

// A big word behind the speaker, or low in front of them when their head fills the top of the frame.
function bigWord(s: Scene, base: Face, color: string | ((y: number, px: number) => CanvasGradient), opts: { most?: number; upper?: boolean; glow?: string; tuck?: number; lead?: Face } = {}): () => void {
  if (!s.now) return () => {};
  const { pen, now } = s;
  const text = opts.upper ? strong(now.beat).toUpperCase() : strong(now.beat), f = numeric(base, text);
  let px = fitPx(pen, text, f, 92, opts.most ?? 30);
  const spot = behindY(s, px, f, opts.tuck);
  if (spot === null) px = Math.min(px, frontPx(f));
  const go = () => {
    const y = spot ?? frontY(s);
    const n = ease(now.age / 0.3);
    pen.save();
    pen.globalAlpha *= shown(now);
    pen.translate(50, y); pen.scale(1.14 - 0.14 * n, 1.14 - 0.14 * n); pen.translate(-50, -y);
    if (opts.glow) shade(s, 4, 0.9, opts.glow); else shade(s, 2.4, 0.4);
    write(pen, text, 50, y, f, px, typeof color === "string" ? color : color(y, px));
    if (opts.lead) {
      const lead = before(now.beat);
      shade(s, 1.4, 0.7);
      const w = widthOf(pen, text, f, px);
      if (lead) write(pen, lead, Math.max(5, 50 - w / 2), y - px * capital(f) - 2.2, opts.lead, 5.4, "#ffffff", "left");
    }
    pen.restore();
  };
  if (spot !== null) { go(); return () => {}; }
  return go;
}

// ---- Styles

const painters: Record<string, (s: Scene) => void> = {
  billboard(s) {
    paint(s, s.clip); dim(s, 0.34, 0.62);
    dots(s, 12, s.h * 0.3, 15, s.accent, 0.35); dots(s, 90, s.h * 0.52, 13, s.accent, 0.3);
    const front = bigWord(s, { font: "sans", weight: 800 }, s.accent, { lead: { font: "sans", weight: 500 } });
    person(s); floor(s, 0.45); front();
    const rest = s.now && after(s.now.beat);
    if (s.now && rest) { s.pen.save(); s.pen.globalAlpha = shown(s.now); shade(s, 1.6, 0.85); write(s.pen, rest, 50, s.line + 5, { font: "sans", weight: 600 }, fitPx(s.pen, rest, { font: "sans", weight: 600 }, 84, 7), "#ffffff"); s.pen.restore(); }
  },
  layers(s) {
    const { pen } = s;
    paint(s, s.clip); dim(s, 0.3, 0.68, "#1a120b");
    // A dial whose needle moves on with every phrase.
    const cx = (s.head?.x ?? 0.5) * 100, cy = (s.head ? s.h - (s.h - s.head.top * s.h) * s.fit.s : s.h * 0.34) + 9, r = 43;
    const at = s.now ? (s.now.index % 5) / 4 : 0.5, was = s.now ? ((s.now.index + 4) % 5) / 4 : 0.5;
    const turn = Math.PI + Math.PI * (was + (at - was) * ease((s.now?.age ?? 1) / 0.5));
    pen.save(); pen.lineCap = "round";
    pen.strokeStyle = alpha(s.accent, 0.3); pen.lineWidth = 0.5;
    for (let i = 0; i <= 40; i++) { const a = Math.PI + (Math.PI * i) / 40, l = i % 5 ? 2 : 4; pen.beginPath(); pen.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); pen.lineTo(cx + Math.cos(a) * (r + l), cy + Math.sin(a) * (r + l)); pen.stroke(); }
    pen.strokeStyle = alpha(s.accent, 0.75); pen.lineWidth = 1.5; shade(s, 2, 0.5, s.accent);
    pen.beginPath(); pen.arc(cx, cy, r - 3, Math.PI, turn); pen.stroke();
    pen.restore();
    const front = counting(s) ? () => {} : bigWord(s, { font: "condensed", weight: 600 }, s.accent, { upper: true, most: 44 });
    person(s); floor(s); front();
    if (!counter(s, "#ffffff")) plate(s);
    karaoke(s, { f: { font: "sans", weight: 600 }, px: 6, on: "#ffffff", off: "#ffffff88", y: s.line + 5, strong: { font: "serif", weight: 600, italic: true, color: s.accent } });
    titleCard(s, s.accent, readableOn(s.accent));
  },
  ribbon(s) {
    const { pen, h } = s;
    paint(s, s.clip); dim(s, 0.42, 0.66, "#0b0718");
    // One ribbon winds round the speaker. The near side stays low, clear of faces and products.
    const point = (a: number) => ({ x: 50 + Math.cos(a) * 62, y: h * 0.98 - (a / TAU) * h * 0.27 + Math.sin(a) * h * 0.05, near: Math.sin(a) > 0 && a < TAU * 0.75 });
    const strand = (near: boolean) => {
      const grow = ease(s.t / 1.2) * TAU * 2.9, drift = s.t * 0.25;
      pen.save(); pen.lineCap = "round";
      for (const [wide, a, light] of [[9, 0.16, 0], [5.4, 0.85, 0], [1.3, 0.8, 0.7]] as const) {
        pen.strokeStyle = alpha(mix(s.accent, "#ffffff", light), a); pen.lineWidth = wide;
        if (light) shade(s, 2, 0.8, s.accent);
        pen.beginPath(); let pen_down = false;
        for (let a = 0; a < grow; a += 0.06) { const p = point(a), q = Math.sin(a * 2 + drift * 3) * 1.6; if (p.near !== near || (!s.person && p.y > h * 0.26 && p.y < h * 0.84)) { pen_down = false; continue; } if (pen_down) pen.lineTo(p.x, p.y + q); else pen.moveTo(p.x, p.y + q); pen_down = true; }
        pen.stroke();
      }
      pen.restore();
    };
    strand(false);
    // A glass card collects the strong words.
    const words = [...s.past, ...(s.now ? [s.now.beat] : [])].slice(-3);
    if (words.length && !s.taken) {
      const w = s.head && s.head.top * h < s.safeTop + 14 ? 33 : 47, x = (s.head?.x ?? 0.5) > 0.5 ? 6 : 94 - w, y = s.safeTop, tall = 7 + words.length * 8.4;
      pen.save(); pen.translate(x + w / 2, y); pen.rotate(x > 20 ? 0.035 : -0.035); pen.translate(-w / 2, 0);
      shade(s, 4, 0.45);
      const g = pen.createLinearGradient(0, 0, w, tall); g.addColorStop(0, "#ffffffe6"); g.addColorStop(1, alpha(mix(s.accent, "#ffffff", 0.72), 0.86));
      pen.fillStyle = g; pen.beginPath(); pen.roundRect(0, 0, w, tall, 3.4); pen.fill(); pen.shadowColor = "transparent";
      words.forEach((b, i) => {
        const n = s.now && b === s.now.beat ? ease(s.now.age / 0.3) : 1, cy = 8.6 + i * 8.4, text = strong(b);
        pen.globalAlpha = n;
        pen.fillStyle = s.accent; pen.beginPath(); pen.arc(6.6, cy - 1.6, 2.3 * n, 0, TAU); pen.fill();
        pen.strokeStyle = readableOn(s.accent); pen.lineWidth = 0.6; pen.beginPath(); pen.moveTo(5.5, cy - 1.6); pen.lineTo(6.3, cy - 0.8); pen.lineTo(7.8, cy - 2.5); pen.stroke();
        write(pen, text, 11, cy, { font: "sans", weight: 650 }, fitPx(pen, text, { font: "sans", weight: 650 }, w - 15, 5), "#1b1330", "left");
      });
      pen.restore();
    }
    person(s); strand(true); floor(s, 0.55);
    button(s);
    if (s.now && s.now.index % 3 === 2) typed(s);
    else karaoke(s, { f: { font: "sans", weight: 600 }, px: 7, on: "#ffffff", off: "#ffffff66", strong: { font: "serif", weight: 700, italic: true, color: mix(s.accent, "#ffffff", 0.55) } });
    titleCard(s, "#171029e6", "#ffffff");
  },
  neon(s) {
    const { pen } = s;
    paint(s, s.clip); drain(s, 0.8); dim(s, 0.4, 0.6, "#050a12");
    const f: Face = { font: "sans", weight: 800 };
    let front = () => {};
    if (s.now) {
      const now = s.now, text = strong(now.beat).toUpperCase(), most = fitPx(pen, text, f, 78, 25);
      const y = behindY(s, most, f, 0.3), px = y === null ? Math.min(most, frontPx(f)) : most, step = widthOf(pen, text, f, px) + 9;
      const row = () => {
        const at = y ?? frontY(s) - 2, slide = (now.age * 16) % step + (1 - ease(now.age / 0.28)) * 60;
        pen.save(); pen.globalAlpha = shown(now);
        for (let x = 50 - step - slide; x < 130; x += step) {
          shade(s, 6, 1, s.accent); write(pen, text, x, at, f, px, s.accent, "center");
          shade(s, 1.5, 1, s.accent); write(pen, text, x, at, f, px, mix(s.accent, "#ffffff", 0.35), "center");
        }
        pen.restore();
      };
      if (y === null) front = row; else row();
    }
    person(s); floor(s, 0.5); front();
    chips(s);
    karaoke(s, { f: { font: "sans", weight: 700 }, px: 6.4, on: "#ffffff", off: "#ffffff70", box: "#05080fcc", block: "#1f4fe0", strong: { font: "sans", weight: 800, color: "#ffffff" } });
  },
  velvet(s) {
    const { pen, h } = s;
    const deep = mix(s.accent, "#000000", 0.82);
    pen.fillStyle = deep; pen.fillRect(0, 0, 100, h);
    const g = pen.createRadialGradient(50, h * 0.36, 2, 50, h * 0.4, h * 0.6);
    g.addColorStop(0, mix(s.accent, "#ffffff", 0.08)); g.addColorStop(0.55, mix(s.accent, "#000000", 0.4)); g.addColorStop(1, deep);
    pen.fillStyle = g; pen.fillRect(0, 0, 100, h);
    // Soft folds, like a curtain.
    for (let i = 0; i < 9; i++) { const x = i * 12.5, k = pen.createLinearGradient(x, 0, x + 12.5, 0); k.addColorStop(0, "#00000030"); k.addColorStop(0.5, "#ffffff0a"); k.addColorStop(1, "#00000030"); pen.fillStyle = k; pen.fillRect(x, 0, 12.6, h); }
    const top = s.safeTop + 2, w = 66;
    pen.save(); pen.beginPath(); pen.roundRect(50 - w / 2, top, w, h * 0.72, 9);
    const p = pen.createLinearGradient(0, top, 0, h * 0.7); p.addColorStop(0, "#ffffff3a"); p.addColorStop(1, "#ffffff08"); pen.fillStyle = p; pen.fill();
    pen.strokeStyle = "#ffffff55"; pen.lineWidth = 0.4; pen.stroke(); pen.restore();
    // A gold orb turns slowly behind the panel.
    const ox = 50 + Math.cos(s.t * 0.5) * 30, oy = h * 0.28 + Math.sin(s.t * 0.5) * 8;
    const orb = pen.createRadialGradient(ox - 3, oy - 3, 1, ox, oy, 11); orb.addColorStop(0, "#fff1bf"); orb.addColorStop(0.5, "#d9a441"); orb.addColorStop(1, "#6b430f");
    pen.save(); shade(s, 5, 0.7, "#d9a441"); pen.fillStyle = orb; pen.beginPath(); pen.arc(ox, oy, 11, 0, TAU); pen.fill(); pen.restore();
    // A glass phone card with the word on it.
    if (s.now && !s.taken && s.now.index % 2) {
      const n = ease(s.now.age / 0.35), x = (s.head?.x ?? 0.5) > 0.5 ? 5 : 67, text = key(s.now.beat), f: Face = { font: "sans", weight: 700 };
      pen.save(); pen.globalAlpha = shown(s.now); pen.translate(x + 14, top + Math.min(14, h * 0.1) + (1 - n) * 12); pen.rotate(x > 40 ? 0.08 : -0.08);
      shade(s, 4, 0.5); pen.fillStyle = "#ffffff24"; pen.beginPath(); pen.roundRect(-14, -23, 28, 46, 5); pen.fill(); pen.shadowColor = "transparent"; pen.strokeStyle = "#ffffff80"; pen.lineWidth = 0.4; pen.stroke();
      pen.fillStyle = "#ffffff66"; pen.beginPath(); pen.roundRect(-5, -20, 10, 2.4, 1.2); pen.fill();
      for (let i = 0; i < 3; i++) { pen.fillStyle = i ? "#ffffff33" : "#ffe3a3"; pen.beginPath(); pen.roundRect(-10, 6 + i * 5, i ? 14 + i * 2 : 20, 2.2, 1.1); pen.fill(); }
      write(pen, text, 0, -3, f, fitPx(pen, text, f, 23, 7), "#ffffff");
      pen.restore();
    }
    if (!s.person) standIn(s);
    const front = bigWord(s, { font: "sans", weight: 800 }, "#ffffff", { most: 24, tuck: 0.22, lead: { font: "serif", weight: 600, italic: true } });
    person(s); floor(s, 0.5); front();
    trend(s);
    karaoke(s, { f: { font: "sans", weight: 650 }, px: 6.2, on: "#ffe3a3", off: "#ffffff80" });
    if (s.now && hasNumber(spoken(s.now.beat))) pill(s, key(s.now.beat), 50, s.line + 14, 5, "#e8b64a", "#2a1605", ease(s.now.age / 0.25));
  },
  gold(s) {
    const { pen, h } = s;
    paint(s, s.clip); drain(s, 0.55); dim(s, 0.3, 0.8);
    const cx = (s.head?.x ?? 0.5) * 100, cy = s.head ? s.head.top * h + 8 : h * 0.34;
    // A slow beam of light and two thin rings.
    pen.save(); pen.globalCompositeOperation = "lighter";
    for (const [k, a] of [[0, 0.22], [2.4, 0.14]] as const) { const at = -Math.PI / 2 + Math.sin(s.t * 0.5 + k) * 0.6, b = pen.createRadialGradient(cx, cy, 2, cx, cy, 90); b.addColorStop(0, alpha(s.accent, a)); b.addColorStop(1, alpha(s.accent, 0)); pen.fillStyle = b; pen.beginPath(); pen.moveTo(cx, cy); pen.arc(cx, cy, 90, at - 0.16, at + 0.16); pen.fill(); }
    pen.restore();
    pen.strokeStyle = alpha(s.accent, 0.4); pen.lineWidth = 0.25;
    for (const r of [34, 47]) { pen.setLineDash(r > 40 ? [0.4, 1.6] : []); pen.beginPath(); pen.arc(cx, cy, r, s.t * 0.15, s.t * 0.15 + TAU * 0.8); pen.stroke(); } pen.setLineDash([]);
    const shine = (y: number, px: number) => { const g = pen.createLinearGradient(0, y - px * 0.7, 0, y); g.addColorStop(0, mix(s.accent, "#ffffff", 0.75)); g.addColorStop(0.45, s.accent); g.addColorStop(0.55, mix(s.accent, "#000000", 0.28)); g.addColorStop(1, mix(s.accent, "#ffffff", 0.35)); return g; };
    const front = counting(s) ? () => {} : bigWord(s, { font: "condensed", weight: 600 }, shine, { upper: true, most: 46 });
    person(s); floor(s); front();
    counter(s, s.accent);
    if (s.now && s.now.index % 3 === 2) quote(s);
    else karaoke(s, { f: { font: "sans", weight: 750 }, px: 6.4, on: s.accent, off: "#ffffffcc" });
    titleCard(s, "#0d0a05", s.accent);
  },
  notes(s) {
    const { pen, h } = s;
    pen.fillStyle = "#f7f2e8"; pen.fillRect(0, 0, 100, h);
    pen.fillStyle = "#1a1a1a0d"; for (let y = 4; y < h; y += 5) for (let x = 2.5; x < 100; x += 5) { pen.beginPath(); pen.arc(x, y, 0.28, 0, TAU); pen.fill(); }
    const tall = h > 140, w = tall ? 74 : h < 70 ? 40 : 56, ch = h * (tall ? 0.46 : 0.5), cy = h - ch - (tall ? 20 : 5);
    const glide = Math.sin(s.t * 0.6) * 1.6;
    card(s, (h < 70 ? 55 : (100 - w) / 2) + glide, h < 70 ? (h - ch) / 2 : cy, w, ch, 0.022 * (s.now && s.now.index % 2 ? -1 : 1), "#ffffff");
    if (!s.now) return;
    const { beat, age } = s.now;
    const ink = "#1b1a18", room = h < 70 ? 46 : 84, x0 = h < 70 ? 5 : 8;
    const base = tall ? 11.5 : h < 70 ? 6.4 : 9;
    const body: Face = { font: "sans", weight: 800 }, loud: Face = { font: "serif", weight: 700, italic: true };
    const time = beat.at + age;
    const rows: { text: string; w: number; f: Face; k: number; loud: boolean; start: number }[][] = [[]];
    let run = 0;
    beat.words.forEach((word, i) => {
      const f = i === beat.strong ? numeric(loud, word.text) : body, k = f === loud ? 1.25 : 1, ww = widthOf(pen, word.text, f, base * k);
      if (run && run + ww > room) { rows.push([]); run = 0; }
      rows[rows.length - 1].push({ text: word.text, w: ww, f, k, loud: i === beat.strong, start: word.start }); run += ww + base * 0.26;
    });
    let y = h < 70 ? h / 2 - ((rows.length - 1) * base * 1.2) / 2 + base * 0.35 : Math.max(s.safeTop + base, cy - 7 - (rows.length - 1) * base * 1.2);
    for (const row of rows) {
      const total = row.reduce((n, p) => n + p.w, 0) + (row.length - 1) * base * 0.26, by = Math.min(1, room / total);
      let x = x0;
      for (const p of row) {
        const n = ease((time - p.start) / 0.2), px = base * by * p.k;
        if (n > 0) {
          pen.save(); pen.globalAlpha = n; pen.translate(0, (1 - n) * 2);
          if (p.loud) {
            // A marker stroke that draws itself, a little uneven.
            const d = ease((time - p.start) / 0.45), end = p.w * by + 2;
            pen.strokeStyle = alpha(mix(s.accent, "#ffe08a", 0.6), 0.75); pen.lineWidth = px * 0.42; pen.lineCap = "butt";
            pen.beginPath(); pen.moveTo(x - 1, y - px * 0.18); pen.quadraticCurveTo(x + end * d * 0.5, y - px * 0.3, x - 1 + end * d, y - px * 0.22); pen.stroke();
          }
          write(pen, p.text, x, y, p.f, px, p.loud ? s.accent : ink, "left");
          if (p.loud && s.now.index % 2) {
            // A loop drawn round the word by hand.
            const d = ease((time - p.start - 0.15) / 0.5), cx = x + (p.w * by) / 2, ry = px * 0.68, rx = (p.w * by) / 2 + 2.4;
            pen.strokeStyle = ink; pen.lineWidth = 0.55; pen.lineCap = "round"; pen.beginPath();
            for (let i = 0; i <= 44 * d; i++) { const a = -2.6 + (i / 40) * TAU, wob = 1 + Math.sin(i * 0.7) * 0.025; const ex = cx + Math.cos(a) * rx * wob, ey = y - px * 0.3 + Math.sin(a) * ry * wob + (i / 44) * 0.8; if (i) pen.lineTo(ex, ey); else pen.moveTo(ex, ey); }
            pen.stroke();
          }
          pen.restore();
        }
        x += (p.w + base * 0.26) * by;
      }
      y += base * 1.2;
    }
    // A hand-drawn arrow from the words to the clip.
    const d = ease((age - 0.3) / 0.5);
    if (d > 0 && h >= 70) {
      const ax = 88, ay = cy - 9;
      pen.save(); pen.strokeStyle = ink; pen.lineWidth = 0.7; pen.lineCap = "round"; pen.beginPath();
      for (let i = 0; i <= 20 * d; i++) { const k = i / 20, px = ax + Math.sin(k * 2.6) * 4, py = ay + k * 11; if (i) pen.lineTo(px, py); else pen.moveTo(px, py); }
      if (d > 0.95) { pen.moveTo(ax - 0.6, ay + 8.2); pen.lineTo(ax + 2, ay + 11.2); pen.lineTo(ax + 4.8, ay + 8.8); }
      pen.stroke(); pen.restore();
    }
  },
  retro(s) {
    const { pen, h } = s;
    const sets = [[s.accent, "#efe2c4"], ["#1f3a93", "#efe2c4"], ["#e0a526", "#3a2417"], ["#1f5b41", "#efe2c4"]];
    const [a, b] = sets[(s.now?.index ?? s.past.length) % sets.length];
    const cx = (s.head?.x ?? 0.5) * 100, cy = s.head ? (h - (h - s.head.top * h) * s.fit.s) + 20 : h * 0.5;
    pen.fillStyle = a; pen.fillRect(0, 0, 100, h);
    const kind = (s.now?.index ?? 0) % 4;
    pen.fillStyle = b;
    if (kind === 2) { for (let y = 0; y < h; y += 14) for (let x = (y / 14) % 2 ? 14 : 0; x < 100; x += 28) pen.fillRect(x, y, 14, 14); }
    else if (kind === 3) { for (let y = -10; y < h + 10; y += 13) { pen.beginPath(); for (let x = 0; x <= 100; x += 5) pen.lineTo(x, y + Math.sin(x / 9 + s.t) * 3); for (let x = 100; x >= 0; x -= 5) pen.lineTo(x, y + 6 + Math.sin(x / 9 + s.t) * 3); pen.fill(); } }
    else if (!kind) { for (let r = 200 - ((s.t * 5) % 16); r > 4; r -= 16) { pen.beginPath(); pen.arc(cx, cy, r, 0, TAU); pen.arc(cx, cy, Math.max(0, r - 8), 0, TAU, true); pen.fill(); } }
    else for (let i = 0; i < 16; i += 1) { const k = (i / 16) * TAU + s.t * 0.12; pen.beginPath(); pen.moveTo(cx, cy); pen.arc(cx, cy, 220, k, k + TAU / 32); pen.fill(); }
    if (!s.person) standIn(s, "#efe2c4");
    if (s.now) {
      const now = s.now, f: Face = { font: "condensed", weight: 600 }, text = strong(now.beat).toUpperCase(), most = fitPx(pen, text, f, 90, 46), spot = behindY(s, most, f, 0.3), px = spot === null ? Math.min(most, frontPx(f)) : most;
      const word = () => {
        const y = spot ?? frontY(s);
        pen.save(); pen.globalAlpha = shown(now); pen.translate(50, y); pen.rotate(-0.035 * (1 - ease(now.age / 0.3)) - 0.02); pen.translate(-50, -y);
        // A solid block shadow, printed slightly out of line.
        for (let i = 7; i > 0; i--) write(pen, text, 50 + i * 0.22, y + i * 0.22, f, px, "#1c120c");
        write(pen, text, 50, y, f, px, "#fff6df"); pen.restore();
      };
      if (spot !== null) word();
      if (s.person) { pen.save(); shade(s, 2.5, 0.5); person(s); pen.restore(); }
      if (spot === null) word();
      const rest = spoken(now.beat), g = numeric({ font: "serif", weight: 700, italic: true }, rest), px2 = fitPx(pen, rest, g, 78, 7), w = widthOf(pen, rest, g, px2);
      pen.save(); pen.globalAlpha = shown(now); pen.translate(50, s.line + 4); pen.rotate(0.018); strip(pen, -w / 2 - 4, -px2 * 0.92, w + 8, px2 * 1.35, "#fff6df", now.index); write(pen, rest, 0, 0, g, px2, "#1c120c"); pen.restore();
    } else person(s);
    stamp(s);
    pen.save(); pen.globalCompositeOperation = "soft-light"; pen.fillStyle = "#ff9d3c66"; pen.fillRect(0, 0, 100, h); pen.restore();
    grain(s, 0.15);
  },
  collage(s) {
    const { pen, h } = s;
    pen.fillStyle = "#e9e1d1"; pen.fillRect(0, 0, 100, h);
    const sky = mix(s.accent, "#ffffff", 0.62);
    pen.save(); shade(s, 1.5, 0.3); strip(pen, 5, 6, 90, h * 0.74, sky, 3); pen.restore();
    dots(s, 50, h * 0.3, 44, mix(s.accent, "#ffffff", 0.2), 0.4);
    const cloud = (x: number, y: number, k: number) => {
      pen.save(); pen.translate(x, y); pen.scale(k, k); shade(s, 1.2, 0.35); pen.fillStyle = "#fbf8f1"; pen.beginPath();
      for (const [dx, dy, r] of [[-7, 0, 4], [-2, -3, 5.4], [5, -1.5, 4.6], [9, 1, 3]]) { pen.moveTo(dx + r, dy); pen.arc(dx, dy, r, 0, TAU); } pen.rect(-8, -1, 18, 5); pen.fill(); pen.restore();
    };
    cloud(16 + s.t * 0.7, h * 0.33, 1); cloud(86 - s.t * 0.5, h * 0.4, 0.8); cloud(80 - s.t * 0.3, s.safeTop + 2, 0.6);
    if (!s.person) standIn(s, "#fbf8f1");
    const f: Face = { font: "serif", weight: 700 }, ink = lightness(s.accent) > 0.3 ? mix(s.accent, "#000000", 0.6) : s.accent;
    const front = bigWord(s, f, ink, { most: 34, tuck: 0.2 });
    if (s.person && s.mask) {
      // The white edge of a paper cut-out.
      pen.save(); for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; pen.save(); pen.translate(Math.cos(a) * 1.05, Math.sin(a) * 1.05); paint(s, s.mask); pen.restore(); } pen.restore();
      person(s);
    }
    pen.save(); shade(s, 1.5, 0.35); strip(pen, -3, h * (h > 140 ? 0.89 : 0.92), 106, h * 0.2, "#e9e1d1", 8); pen.restore();
    front();
    if (s.now) {
      const text = spoken(s.now.beat), g = numeric({ font: "serif", weight: 700 }, text), px = fitPx(pen, text, g, 78, 7), w = widthOf(pen, text, g, px);
      pen.save(); pen.globalAlpha = shown(s.now); pen.translate(50, s.line + 2); pen.rotate(s.now.index % 2 ? 0.025 : -0.025); shade(s, 1.5, 0.4); strip(pen, -w / 2 - 4, -px, w + 8, px * 1.5, "#fffdf6", s.now.index + 20); pen.shadowColor = "transparent"; write(pen, text, 0, 0, g, px, "#1d2433"); pen.restore();
    }
    grain(s, 0.14);
  },
};
// A strip of torn paper.
function strip(pen: Pen, x: number, y: number, w: number, h: number, color: string, seed: number) {
  const n = Math.max(6, Math.round(w / 2.2)), m = Math.max(3, Math.round(h / 2.2)), j = (i: number) => (noise(seed * 91 + i) - 0.5) * 1;
  pen.fillStyle = color; pen.beginPath(); pen.moveTo(x, y);
  for (let i = 1; i <= n; i++) pen.lineTo(x + (w * i) / n, y + j(i));
  for (let i = 1; i <= m; i++) pen.lineTo(x + w + j(i + 200), y + (h * i) / m);
  for (let i = 1; i <= n; i++) pen.lineTo(x + w - (w * i) / n, y + h + j(i + 400));
  for (let i = 1; i < m; i++) pen.lineTo(x + j(i + 600), y + h - (h * i) / m);
  pen.closePath(); pen.fill();
}

// Backdrop styles can move the speaker down to make room for the word. The others keep them where they were filmed.
const roomy = new Set(["velvet", "retro", "collage"]);
const layer: { person?: Canvas } = {};
const timed = new WeakMap<Shot, Beat[]>();

export function drawStyled(target: Canvas, doc: Doc, size: Size, clip: Canvas, cut: Cut | null, at: { shot: number; time: number }) {
  const style = styleOf(doc), shot = doc.shots?.[at.shot];
  const pen = target.getContext("2d")!;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  if (!style || !shot) { pen.drawImage(clip, 0, 0, target.width, target.height); return; }
  let person: Canvas | null = null;
  if (cut) {
    person = layer.person ??= canvasOf(target.width, target.height);
    if (person.width !== target.width || person.height !== target.height) { person.width = target.width; person.height = target.height; }
    const p = person.getContext("2d")!;
    p.globalCompositeOperation = "copy"; p.imageSmoothingQuality = "high"; p.drawImage(cut.mask, 0, 0, target.width, target.height);
    p.globalCompositeOperation = "source-in"; p.drawImage(clip, 0, 0, target.width, target.height);
    p.globalCompositeOperation = "source-over";
  }
  let beats = timed.get(shot);
  if (!beats) timed.set(shot, (beats = beatsOf(shot)));
  // A style is drawn around words. Without any, its decoration alone looks broken, so the clip plays as it is.
  if (!beats.length) { pen.drawImage(clip, 0, 0, target.width, target.height); return; }
  const now = beatAt(beats, at.time);
  const h = heightOf(size), unit = target.width / 100, tall = size === "9:16";
  const safeTop = tall ? 15 : h < 70 ? 4 : 6;
  let fit = { s: 1, x: 50 };
  // Someone who runs off both sides can't be made smaller without showing where the frame cut them.
  if (cut && roomy.has(style.id) && !(cut.head.left && cut.head.right)) fit = { s: clamp(0.66 / (1 - cut.head.top), 0.72, 1), x: cut.head.left ? 0 : cut.head.right ? 100 : 50 };
  pen.save();
  pen.setTransform(unit, 0, 0, unit, 0, 0);
  painters[style.id]({
    pen, unit, h, t: at.time, accent: accentOf(doc), now, past: beats.filter((b) => b.until <= at.time), clip, person, mask: cut?.mask ?? null, head: cut?.head ?? null, fit, safeTop,
    line: tall ? h - 33 : h - (h < 70 ? 9 : 14), shotSeconds: shot.seconds, taken: popAge(doc, shot, at.time) !== null,
  });
  pen.restore();
  pen.setTransform(1, 0, 0, 1, 0, 0);
}
export const needsCutout = (doc: Doc) => !!styleOf(doc)?.cutout;
