// Reads a photo: where the subject is, how busy it is, and which colours suit it. Runs the same in the browser and on
// the server, on a small copy of the photo (about 96 pixels across).
import type { Focus } from "./doc";

export type Look = {
  focus: Focus;
  // 0 for a plain backdrop, about 1 for a very busy photo.
  busy: number;
  // A deep colour taken from the photo, dark enough for white words.
  deep: string;
};

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

function hsl(r: number, g: number, b: number) {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const l = (hi + lo) / 2;
  const d = hi - lo;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}
function fromHsl(h: number, s: number, l: number) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

// data holds `channels` bytes per pixel (3 or 4), row by row.
export function readLook(data: ArrayLike<number>, w: number, h: number, channels = 4): Look {
  const at = (x: number, y: number) => (y * w + x) * channels;
  // The colour around the edges is taken as the backdrop.
  let edge = [0, 0, 0];
  let n = 0;
  const rim = Math.max(1, Math.round(Math.min(w, h) * 0.08));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x >= rim && x < w - rim && y >= rim && y < h - rim) continue;
      const i = at(x, y);
      edge = [edge[0] + data[i], edge[1] + data[i + 1], edge[2] + data[i + 2]];
      n++;
    }
  edge = edge.map((v) => v / n);

  // How much each pixel stands out: far from the backdrop's colour, or full of detail, and nearer the middle.
  const score = new Float32Array(w * h);
  let detail = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = at(x, y);
      const lum = (j: number) => data[j] * 0.3 + data[j + 1] * 0.59 + data[j + 2] * 0.11;
      const grad = Math.abs(lum(at(x + 1, y)) - lum(at(x - 1, y))) + Math.abs(lum(at(x, y + 1)) - lum(at(x, y - 1)));
      const far = Math.hypot(data[i] - edge[0], data[i + 1] - edge[1], data[i + 2] - edge[2]);
      const dx = x / w - 0.5;
      const dy = y / h - 0.5;
      score[y * w + x] = (far / 255 + Math.min(1, grad / 80) * 0.5) * (1 - 1.2 * (dx * dx + dy * dy));
      detail += Math.min(1, grad / 60);
    }
  const busy = Math.min(1, (detail / ((w - 2) * (h - 2))) * 1.4);

  // The box around the strongest tenth of pixels, trimmed so stray specks don't stretch it.
  const sorted = Float32Array.from(score).sort();
  const cut = sorted[Math.floor(sorted.length * 0.8)];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (score[y * w + x] > cut) xs.push(x), ys.push(y);
  const pct = (list: number[], p: number) => list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * p))] ?? 0;
  let focus: Focus = { x: 25, y: 25, w: 50, h: 50 };
  if (xs.length > 8) {
    const [x0, x1, y0, y1] = [pct([...xs], 0.04), pct([...xs], 0.96), pct([...ys], 0.04), pct([...ys], 0.96)];
    focus = { x: (x0 / w) * 100, y: (y0 / h) * 100, w: ((x1 - x0 + 1) / w) * 100, h: ((y1 - y0 + 1) / h) * 100 };
  }

  // The most common lively colour in the photo, made deep enough to carry white words.
  const bins = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < w * h * channels; i += channels * 2) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(k) ?? { r: 0, g: 0, b: 0, n: 0 };
    bins.set(k, { r: bin.r + r, g: bin.g + g, b: bin.b + b, n: bin.n + 1 });
  }
  const ranked = [...bins.values()]
    .map((c) => ({ ...hsl(c.r / c.n, c.g / c.n, c.b / c.n), n: c.n }))
    .sort((a, b) => b.n * (0.25 + b.s) - a.n * (0.25 + a.s));
  const top = ranked.find((c) => c.s > 0.18 && c.l > 0.08 && c.l < 0.92) ?? ranked[0] ?? { h: 0, s: 0, l: 0.1 };
  const deep = fromHsl(top.h, Math.min(0.62, Math.max(0.12, top.s * 0.85)), 0.2);
  return { focus, busy, deep };
}

// Reads a picture in the browser.
export function lookAt(source: CanvasImageSource, w: number, h: number): Look {
  const by = 96 / Math.max(w, h);
  const [cw, ch] = [Math.max(8, Math.round(w * by)), Math.max(8, Math.round(h * by))];
  const c = new OffscreenCanvas(cw, ch);
  const pen = c.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(source, 0, 0, cw, ch);
  return readLook(pen.getImageData(0, 0, cw, ch).data, cw, ch, 4);
}
