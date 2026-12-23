// Turning files into pictures, and ads into files.
import { CanvasSource, CanvasSink, AudioBufferSink, AudioBufferSource, Input, BlobSource, ALL_FORMATS, Output, Mp4OutputFormat, BufferTarget, QUALITY_HIGH, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from "mediabunny";
import { asEndCard, endsWithCard, heightOf, type Doc, type Size } from "./doc";
import { draw, END_FADE, END_SECONDS, loadFonts, MOTION_SECONDS, type Assets, type Picture } from "./draw";
import { getBlob } from "./store";

const OUT = 1080;
const FPS = 30;

export async function openPicture(blob: Blob): Promise<Picture> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // An SVG without a size reports 0.
    return { source: img, w: img.naturalWidth || 400, h: img.naturalHeight || 400 };
  } catch {
    throw new Error("That file didn't open as a photo. Try a JPG or PNG.");
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

const cache = new Map<string, Promise<Picture | null>>();
export const forgetPictures = () => cache.clear();
export function pictureOf(id: string | null | undefined): Promise<Picture | null> {
  if (!id) return Promise.resolve(null);
  let hit = cache.get(id);
  if (!hit) {
    hit = getBlob(id).then((b) => (b ? openPicture(b) : null)).catch(() => {
      // Try again next time. A photo from an account can fail once on a weak connection.
      cache.delete(id);
      return null;
    });
    cache.set(id, hit);
    // Phones run out of memory with many decoded photos.
    if (cache.size > 40) cache.delete(cache.keys().next().value!);
  }
  return hit;
}

export async function stillAssets(doc: Doc): Promise<Assets> {
  const [media, logo] = await Promise.all([pictureOf(doc.media?.kind === "video" ? doc.media.poster : doc.media?.blob), pictureOf(doc.logo)]);
  return { media, logo };
}

const canvasOf = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error("This browser couldn't make the file."))), type, q));

// Phone photos can be 12 MB. Everything the studio stores or sends is first brought down to a sensible size.
export async function shrink(file: Blob, longest = 2000, shape?: number): Promise<Blob> {
  const pic = await openPicture(file);
  const crop = shape ? { w: Math.min(pic.w, pic.h * shape), h: Math.min(pic.h, pic.w / shape) } : pic;
  const by = Math.min(1, longest / Math.max(crop.w, crop.h));
  const c = canvasOf(Math.round(crop.w * by), Math.round(crop.h * by));
  const pen = c.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, c.width, c.height);
  pen.drawImage(pic.source, (-(pic.w - crop.w) / 2) * by, (-(pic.h - crop.h) / 2) * by, pic.w * by, pic.h * by);
  return toBlob(c, "image/jpeg", 0.9);
}

export async function shrinkLogo(file: Blob): Promise<{ blob: Blob; color: string | null }> {
  const pic = await openPicture(file);
  const by = Math.min(1, 800 / Math.max(pic.w, pic.h));
  const c = canvasOf(Math.max(1, Math.round(pic.w * by)), Math.max(1, Math.round(pic.h * by)));
  const pen = c.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(pic.source, 0, 0, c.width, c.height);
  // The most common strong colour, leaving out transparent, white and grey areas.
  const { data } = pen.getImageData(0, 0, c.width, c.height);
  const seen = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < data.length; i += 16) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200 || Math.max(r, g, b) - Math.min(r, g, b) < 40) continue;
    const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const s = seen.get(k) ?? [0, 0, 0, 0];
    seen.set(k, [s[0] + r, s[1] + g, s[2] + b, s[3] + 1]);
  }
  const top = [...seen.values()].sort((x, y) => y[3] - x[3])[0];
  const color = top ? "#" + top.slice(0, 3).map((v) => Math.round(v / top[3]).toString(16).padStart(2, "0")).join("") : null;
  return { blob: await toBlob(c, "image/png"), color };
}

const openVideo = (blob: Blob) => new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });

export async function posterOf(video: Blob): Promise<Blob> {
  const track = await openVideo(video).getPrimaryVideoTrack();
  if (!track) throw new Error("The finished video couldn't be opened.");
  const frame = await new CanvasSink(track, { poolSize: 1 }).getCanvas((await track.getFirstTimestamp()) + 1);
  if (!frame) throw new Error("The finished video couldn't be opened.");
  const c = canvasOf(frame.canvas.width, frame.canvas.height);
  c.getContext("2d")!.drawImage(frame.canvas, 0, 0);
  return toBlob(c, "image/jpeg", 0.88);
}

export async function exportImage(doc: Doc, size: Size): Promise<Blob> {
  await loadFonts();
  const c = canvasOf(OUT, Math.round((OUT * heightOf(size)) / 100));
  draw(c.getContext("2d")!, OUT, doc, size, await stillAssets(doc));
  return toBlob(c, "image/png");
}

// The clip's last frame fading into the end card, t seconds after the clip ends. The editor's preview uses it too.
export function drawEnding(pen: CanvasRenderingContext2D, w: number, doc: Doc, size: Size, still: Assets, assets: Assets, t: number, caption?: string) {
  const card = asEndCard(doc);
  const fade = Math.min(1, t / END_FADE);
  draw(pen, w, doc, size, still, { layer: "base", caption });
  pen.globalAlpha = 1 - fade;
  draw(pen, w, doc, size, still, { layer: "words", caption });
  pen.globalAlpha = fade;
  draw(pen, w, card, size, assets, { layer: "base" });
  pen.globalAlpha = 1;
  draw(pen, w, card, size, assets, { layer: "words", time: t });
}

export async function exportVideo(doc: Doc, size: Size, onProgress: (n: number) => void): Promise<Blob> {
  await loadFonts();
  const w = OUT;
  // Video encoders need even sides.
  const h = Math.round((OUT * heightOf(size)) / 200) * 2;
  const codec = typeof VideoEncoder === "undefined" ? null : await getFirstEncodableVideoCodec(["avc", "hevc", "vp9"], { width: w, height: h });
  if (!codec) throw new Error("This browser can't save videos. Update it, or use Chrome or Safari on a newer phone or computer.");
  const c = canvasOf(w, h);
  const pen = c.getContext("2d")!;
  const assets = await stillAssets(doc);
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });

  // A product video plays its shots in order, each with its caption. A single clip is one shot without one.
  const parts = doc.media?.kind !== "video" ? [] : doc.shots?.length ? doc.shots.map((s) => ({ blob: s.blob, words: s.words as string | undefined })) : [{ blob: doc.media.blob, words: undefined }];
  const clips = await Promise.all(parts.map(async (p) => (p.blob ? await getBlob(p.blob) : null)));
  if (clips.some((c) => !c)) throw new Error("A video clip is missing from this browser.");
  const source = new CanvasSource(c, { codec, quality: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: FPS });
  if (clips.length) {
    const inputs = await Promise.all(clips.map(async (clip) => {
      const input = openVideo(clip!);
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode())) throw new Error("This browser can't open the video clip.");
      const sound = await input.getPrimaryAudioTrack();
      const first = await track.getFirstTimestamp();
      return { track, sound: sound && (await sound.canDecode()) ? sound : null, first, length: (await track.computeDuration()) - first };
    }));
    // Sound comes from the shots. It keeps the first shot's format. A shot in another format stays quiet.
    const heard = inputs.find((i) => i.sound)?.sound ?? null;
    const soundCodec = heard ? await getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: heard.numberOfChannels, sampleRate: heard.sampleRate }) : null;
    const audio = soundCodec ? new AudioBufferSource({ codec: soundCodec, bitrate: QUALITY_HIGH }) : null;
    if (audio) output.addAudioTrack(audio);
    await output.start();

    const ending = endsWithCard(doc);
    const length = inputs.reduce((t, i) => t + i.length, 0);
    const total = length + (ending ? END_SECONDS : 0);
    // The last frame stays on screen under the end card.
    let last: HTMLCanvasElement | null = null;
    let offset = 0;
    let at = 0;
    for (const [n, { track, first, length: own }] of inputs.entries()) {
      for await (const frame of new CanvasSink(track, { poolSize: 2 }).canvases()) {
        const t = frame.timestamp - first;
        at = offset + t;
        const media = { source: frame.canvas, w: frame.canvas.width, h: frame.canvas.height };
        draw(pen, w, doc, size, { ...assets, media }, { time: t, caption: parts[n].words });
        if (ending && n === inputs.length - 1) {
          last ??= canvasOf(frame.canvas.width, frame.canvas.height);
          last.getContext("2d")!.drawImage(frame.canvas, 0, 0);
        }
        await source.add(at, frame.duration);
        onProgress((at / total) * 0.9);
      }
      offset += own;
    }
    if (ending) {
      const from = Math.max(at + 1 / FPS, length);
      const still = { ...assets, media: last ? { source: last, w: last.width, h: last.height } : assets.media };
      for (let i = 0; i < END_SECONDS * FPS; i++) {
        const t = i / FPS;
        drawEnding(pen, w, doc, size, still, assets, t, parts.at(-1)?.words);
        await source.add(from + t, 1 / FPS);
        if (i % 6 === 0) {
          onProgress(((length + t) / total) * 0.9);
          await new Promise((r) => setTimeout(r));
        }
      }
    }
    if (audio && heard) {
      const { numberOfChannels, sampleRate } = heard;
      const quiet = (secs: number) => (secs > 0.02 ? audio.add(new AudioBuffer({ length: Math.round(secs * sampleRate), numberOfChannels, sampleRate })) : undefined);
      // Each shot's sound fills exactly its own length, so sound stays in step with the picture.
      let placed = 0;
      let end = 0;
      for (const { sound, first, length: own } of inputs) {
        end += own;
        if (sound && sound.numberOfChannels === numberOfChannels && sound.sampleRate === sampleRate) {
          for await (const { buffer } of new AudioBufferSink(sound).buffers(first, first + own)) {
            const room = end - placed;
            if (room <= 0.01) break;
            if (buffer.duration > room) {
              const cut = new AudioBuffer({ length: Math.round(room * sampleRate), numberOfChannels, sampleRate });
              for (let ch = 0; ch < numberOfChannels; ch++) cut.copyToChannel(buffer.getChannelData(ch).subarray(0, cut.length), ch);
              await audio.add(cut);
              placed += cut.duration;
            } else {
              await audio.add(buffer);
              placed += buffer.duration;
            }
          }
        }
        await quiet(end - placed);
        placed = Math.max(placed, end);
      }
      // Quiet under the end card, so sound and picture end together.
      await quiet(total - placed);
    }
    await output.finalize();
    onProgress(1);
  } else {
    await output.start();
    const frames = MOTION_SECONDS * FPS;
    for (let i = 0; i < frames; i++) {
      draw(pen, w, doc, size, assets, { time: i / FPS, zoom: true });
      await source.add(i / FPS, 1 / FPS);
      if (i % 6 === 0) {
        onProgress(i / frames);
        await new Promise((r) => setTimeout(r));
      }
    }
    await output.finalize();
  }
  return new Blob([target.buffer!], { type: "video/mp4" });
}
