// The first and last frames an AI clip is asked to start and end on. Runs on the server.
// The first is the person's own photo, filling a Story. The last is the end card without its words:
// the photo in a rounded square on the brand colour. The studio draws the words over it, so they stay sharp and editable.
import sharp from "sharp";
import { cropOf, endPhoto, heightOf, type Focus } from "./doc";
import { readLook } from "./look";
import type { Photo } from "./providers";

const W = 720;
const H = 1280;
const asPhoto = (b: Buffer): Photo => ({ type: "image/jpeg", bytes: new Uint8Array(b).buffer });
const HEX = /^#[0-9a-f]{6}$/i;

async function focusOf(bytes: Buffer): Promise<Focus | undefined> {
  try {
    const { data, info } = await sharp(bytes).resize(96, 96, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
    return readLook(data, info.width, info.height, info.channels).focus;
  } catch {
    return undefined;
  }
}

// Cuts the photo to fill a frame of w × h pixels, keeping the subject in view.
async function cover(photo: Buffer, size: { w: number; h: number }, pw: number, ph: number, focus: Focus | undefined, w: number, h: number) {
  const c = cropOf(size, pw / ph, undefined, focus);
  const by = Math.max(w / pw, h / ph);
  const [sw, sh] = [Math.round(pw * by), Math.round(ph * by)];
  return sharp(photo)
    .resize(sw, sh)
    .extract({ left: Math.round(((sw - w) * c.x) / 100), top: Math.round(((sh - h) * c.y) / 100), width: w, height: h })
    .toBuffer();
}

export async function clipFrames(bytes: Buffer | Uint8Array, main: string): Promise<{ first: Photo; last: Photo }> {
  const photo = await sharp(bytes).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").jpeg({ quality: 92 }).toBuffer();
  const { width: pw = W, height: ph = H } = await sharp(photo).metadata();
  const focus = await focusOf(photo);
  const first = await cover(photo, { w: 100, h: heightOf("9:16") }, pw, ph, focus, W, H);

  const unit = W / 100;
  const box = endPhoto("9:16");
  const [x, y, side, r] = [box.x, box.y, box.w, box.r].map((v) => Math.round(v * unit));
  const square = await cover(photo, { w: box.w, h: box.h }, pw, ph, focus, side, side);
  const mask = Buffer.from(`<svg width="${side}" height="${side}"><rect width="${side}" height="${side}" rx="${r}" ry="${r}"/></svg>`);
  const rounded = await sharp(square).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  const last = await sharp({ create: { width: W, height: H, channels: 3, background: HEX.test(main) ? main : "#121212" } })
    .composite([{ input: rounded, left: x, top: y }])
    .jpeg({ quality: 92 })
    .toBuffer();
  return { first: asPhoto(await sharp(first).jpeg({ quality: 92 }).toBuffer()), last: asPhoto(last) };
}
