// Finds the person in a video frame, on the device. Nothing is uploaded. The model also knows things a person holds,
// so a product in the hand stays in front with them.
import type { ImageSegmenter } from "@mediapipe/tasks-vision";

const HOME = "/vendor/cutout";
const SIDE = 384;
type Canvas = HTMLCanvasElement;
const canvasOf = (w: number, h: number): Canvas => Object.assign(document.createElement("canvas"), { width: w, height: h });

async function open(delegate: "GPU" | "CPU"): Promise<ImageSegmenter> {
  const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(HOME);
  return ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: HOME + "/selfie_multiclass_256x256.tflite", delegate },
    runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false,
  });
}
// How much of each pixel belongs to the person. The first mask is the background.
function read(model: ImageSegmenter, input: Canvas): Float32Array {
  const result = model.segment(input);
  try {
    const back = result.confidenceMasks![0].getAsFloat32Array();
    return Float32Array.from(back, (v) => 1 - v);
  } finally { result.close(); }
}

let ready: Promise<{ model: ImageSegmenter; fast: boolean }> | null = null;
// Some graphics chips return wrong masks without an error, so the fast path is used only after it agrees with the slow one.
async function prepare(input: Canvas) {
  const slow = await open("CPU");
  const want = read(slow, input);
  try {
    const quick = await open("GPU");
    read(quick, input);
    const begun = performance.now();
    const got = read(quick, input);
    const time = performance.now() - begun;
    let off = got.length === want.length ? 0 : 1e9;
    for (let i = 0; i < got.length; i++) off += Math.abs(got[i] - want[i]);
    if (off / want.length < 0.03 && time < 120) { slow.close(); return { model: quick, fast: true }; }
    quick.close();
  } catch { /* No usable graphics chip. */ }
  return { model: slow, fast: false };
}

// Where the person is, from 0 to 1 of the frame. left and right say whether they run off that side.
export type Head = { x: number; top: number; left: boolean; right: boolean };
export type Cut = { mask: Canvas; head: Head };

export class Cutout {
  private input: Canvas;
  private mask: Canvas;
  private soft: Float32Array | null = null;
  private head: Head | null = null;
  private shot = -1;
  private count = 0;
  private found = false;
  private misses = 0;
  constructor(width: number, height: number) {
    const by = SIDE / Math.max(width, height);
    this.input = canvasOf(Math.round(width * by), Math.round(height * by));
    this.mask = canvasOf(this.input.width, this.input.height);
  }
  async find(frame: CanvasImageSource, shot: number): Promise<Cut | null> {
    const { width: w, height: h } = this.input;
    this.input.getContext("2d", { willReadFrequently: true })!.drawImage(frame, 0, 0, w, h);
    const { model, fast } = await (ready ??= prepare(this.input).catch((e) => { ready = null; throw e; }));
    if (shot !== this.shot) { this.shot = shot; this.soft = null; this.head = null; this.count = 0; this.misses = 0; }
    // Without a graphics chip every second frame reuses the mask before it, to keep the wait reasonable.
    if (!fast && this.soft && this.count++ % 2 === 1) return this.cut();
    const now = read(model, this.input);
    const old = this.soft;
    // A little of the last mask steadies the edge. Where it changed a lot, the person moved, so the new one wins.
    if (old) for (let i = 0; i < now.length; i++) { const d = Math.abs(now[i] - old[i]); now[i] += (old[i] - now[i]) * 0.45 * (1 - Math.min(1, d * 2.5)); }
    this.soft = now;
    const pen = this.mask.getContext("2d")!;
    const image = pen.createImageData(w, h);
    const rows = new Float32Array(h);
    let all = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const v = Math.min(1, Math.max(0, (now[i] - 0.35) / 0.45));
      const a = v * v * (3 - 2 * v);
      image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = 255;
      image.data[i * 4 + 3] = a * 255;
      if (a > 0.5) { rows[y]++; all++; }
    }
    pen.putImageData(image, 0, 0);
    const there = all / (w * h) > 0.06;
    if (!old) this.found = there;
    else if (there !== this.found) { if (++this.misses > 8) { this.found = there; this.misses = 0; } } else this.misses = 0;
    if (there) {
      let top = 0;
      while (top < h - 1 && rows[top] < w * 0.06) top++;
      let sum = 0, n = 0, left = 0, right = 0;
      const solid = (x: number, y: number) => image.data[(y * w + x) * 4 + 3] > 127;
      for (let y = top; y < Math.min(h, top + h * 0.14); y++) for (let x = 0; x < w; x++) if (solid(x, y)) { sum += x; n++; }
      for (let y = top; y < h * 0.97; y++) { if (solid(1, y)) left++; if (solid(w - 2, y)) right++; }
      const next = { x: sum / Math.max(1, n) / w, top: top / h, left: left > h * 0.03, right: right > h * 0.03 };
      const by = this.head ? 0.08 : 1;
      const was = this.head ?? next;
      this.head = { x: was.x + (next.x - was.x) * by, top: was.top + (next.top - was.top) * by, left: was.left, right: was.right };
    }
    return this.cut();
  }
  private cut(): Cut | null { return this.found && this.head ? { mask: this.mask, head: this.head } : null; }
}
