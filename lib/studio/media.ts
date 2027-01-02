// Turning files into pictures, and ads into files.
import { CanvasSource, CanvasSink, AudioBufferSink, AudioBufferSource, Input, BlobSource, ALL_FORMATS, Output, Mp4OutputFormat, WebMOutputFormat, BufferTarget, QUALITY_HIGH, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from "mediabunny";
import { asEndCard, captionAt, endsWithCard, hasSound, heightOf, type Doc, type Size } from "./doc";
import { draw, END_FADE, END_SECONDS, loadFonts, MOTION_SECONDS, type Assets, type Picture } from "./draw";
import { exportIssue, loadMedia } from "./quality";
import { voicePresent } from "./ugc";
import { getBlob } from "./store";
import {volumeOf} from "./video-edit";
import { styleOf } from "./edit-style";
import { stylist } from "./style-frames";
import { camera, cues, drawPop, synth } from "./effects";
import { wav } from "./hyperframes";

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

export type BlobReader = (id: string) => Promise<Blob | null>;
export async function stillAssets(doc: Doc, resolve?: BlobReader): Promise<Assets> {
  const picture = async (id: string | null | undefined) => {
    if (!resolve) return pictureOf(id);
    const file = id ? await resolve(id) : null;
    return file ? openPicture(file) : null;
  };
  const [media, logo] = await Promise.all([picture(doc.media?.kind === "video" ? doc.media.poster : doc.media?.blob), picture(doc.logo)]);
  const inserts = await Promise.all((doc.shots ?? []).map(s =>
    s.view === "product" || s.originalFallback ? media : s.view === "in-hand" && !s.moving ? picture(s.blob) : null));
  return { media, logo, inserts, product: doc.productOverlay ? media : null };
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

export async function exportImage(doc: Doc, size: Size, resolve?: BlobReader): Promise<Blob> {
  await loadFonts();
  const c = canvasOf(OUT, Math.round((OUT * heightOf(size)) / 100));
  draw(c.getContext("2d")!, OUT, doc, size, await stillAssets(doc, resolve));
  return toBlob(c, "image/png");
}

// The clip's last frame fading into the end card, t seconds after the clip ends. The editor's preview uses it too.
export function drawEnding(pen: CanvasRenderingContext2D, w: number, doc: Doc, size: Size, still: Assets, assets: Assets, t: number, caption?: string, final?: HTMLCanvasElement | null) {
  const card = asEndCard(doc);
  const fade = Math.min(1, t / END_FADE);
  // A styled video fades from its last finished frame.
  if (final) pen.drawImage(final, 0, 0);
  else {
    draw(pen, w, doc, size, still, { layer: "base", caption });
    pen.globalAlpha = 1 - fade;
    draw(pen, w, doc, size, still, { layer: "words", caption });
  }
  pen.globalAlpha = fade;
  draw(pen, w, card, size, assets, { layer: "base" });
  pen.globalAlpha = 1;
  draw(pen, w, card, size, assets, { layer: "words", time: t });
}

// ---- A product video's own timeline and sound

// When each shot starts and how long it lasts, and the whole length with the end card.
export function timeline(doc: Doc) {
  let at = 0;
  const parts = (doc.shots ?? []).map((s) => {
    const part = { start: at, seconds: s.seconds };
    at += s.seconds;
    return part;
  });
  return { parts, shots: at, total: at + (endsWithCard(doc) ? END_SECONDS : 0) };
}

const RATE = 48_000;
const decoded = new Map<string, Promise<AudioBuffer | null>>();
function soundOf(id: string, ctx: BaseAudioContext): Promise<AudioBuffer | null> {
  let hit = decoded.get(id);
  if (!hit) {
    hit = loadMedia(()=>getBlob(id)).then(async b=>{
      if(!b) { decoded.delete(id); return null; }
      return ctx.decodeAudioData(await b.arrayBuffer());
    }).catch(() => {
      decoded.delete(id);
      return null;
    });
    decoded.set(id, hit);
  }
  return hit;
}

// The voice of each shot at its start, with the music under all of it, quieter under the voice and fading at the end.
export async function mixSound(doc: Doc): Promise<AudioBuffer> {
  const { parts, total } = timeline(doc);
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * RATE)), RATE);
  const shots = doc.shots ?? [];
  const [voices, music] = await Promise.all([
    Promise.all(shots.map((s) => (s.voice ? soundOf(s.voice, ctx) : null))),
    doc.music ? soundOf(doc.music, ctx) : null,
  ]);
  voices.forEach((v, i) => {
    if (shots[i].voice && !v) throw Error("Missing audio in shot "+(i+1)+". Retry assembly.");
    if (doc.productOverlay && (!v || v.duration > parts[i].seconds + 0.08 ||
        !voicePresent(v.getChannelData(0), v.sampleRate))) {
      decoded.delete(shots[i].voice ?? "");
      throw Error(`Shot ${i + 1} has missing, silent, interrupted or overlong speech. Check the voice before exporting.`);
    }
    if (!v) return;
    const node = new AudioBufferSourceNode(ctx, { buffer: v });
    node.connect(new GainNode(ctx,{gain:volumeOf(doc.audioMix?.voice)})).connect(ctx.destination);
    // A line never runs into the next shot.
    node.start(parts[i].start, 0, Math.min(v.duration, parts[i].seconds));
  });
  if (music) {
    const gain = new GainNode(ctx, { gain: 0 });
    // Dip just before each line, release in pauses and bring up the end card.
    const spoken = voices.flatMap((v,i) => v ? [{start:parts[i].start, end:parts[i].start + Math.min(v.duration,parts[i].seconds)}] : []);
    for (let tick = 1; tick < total * 20; tick++) {
      const t = tick / 20;
      const duck = spoken.reduce((n,s) => Math.max(n, Math.min(1, 1+(t-s.start)/0.2, 1+(s.end-t)/0.45)), 0);
      const level = spoken.length ? 0.34 - duck * 0.19 : 0.5;
      gain.gain.linearRampToValueAtTime(level * volumeOf(doc.audioMix?.music) * Math.min(1,t/0.4,(total-t)/1.5), t);
    }
    gain.gain.linearRampToValueAtTime(0, total);
    const node = new AudioBufferSourceNode(ctx, { buffer: music, loop: music.duration < total });
    node.connect(gain).connect(ctx.destination);
    node.start(0);
  }
  return ctx.startRendering();
}

// Local imported clips use a fixed timeline and preserve their own audio, regardless of source encoding.
export async function inspectVideo(blob: Blob) {
  const input = openVideo(blob);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode())) throw Error("This video cannot be decoded in your browser.");
    const sound = await input.getPrimaryAudioTrack();
    return { seconds: (await track.computeDuration()) - (await track.getFirstTimestamp()), audio: !!sound && await sound.canDecode() };
  } finally { input.dispose(); }
}

/** Inspect the actual video before storage; take a frame even for very short clips. */
export async function prepareVideoUpload(blob:Blob){
  const input=openVideo(blob);
  try {
    const track=await input.getPrimaryVideoTrack();
    if(!track||!(await track.canDecode()))throw Error("This browser cannot decode the video. Try an H.264 MP4.");
    const first=await track.getFirstTimestamp();
    const seconds=(await track.computeDuration())-first;
    if(!Number.isFinite(seconds)||seconds<1||seconds>60)throw Error("Choose a video from 1 to 60 seconds long.");
    const sound=await input.getPrimaryAudioTrack();
    if(sound&&!(await sound.canDecode()))throw Error("The audio format cannot be decoded. Try an MP4 with AAC audio.");
    const frame=await new CanvasSink(track,{poolSize:1}).getCanvas(first+Math.min(.25,seconds/2));
    if(!frame)throw Error("Could not read a video frame.");
    const {width,height}=frame.canvas;
    const scale=Math.min(1,720/Math.max(width,height));
    const poster=canvasOf(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)));
    poster.getContext("2d")!.drawImage(frame.canvas,0,0,poster.width,poster.height);
    return {seconds,width,height,poster:await toBlob(poster,"image/jpeg",.88)};
  }finally{input.dispose();}
}

/** Decode source audio at its original timing, trim it to each scene and mix in scene order. */
export async function uploadedSound(doc:Doc,resolve:BlobReader=getBlob as BlobReader):Promise<AudioBuffer|null>{
  const shots=doc.shots??[];
  const total=shots.reduce((n,s)=>n+s.seconds,endsWithCard(doc)?END_SECONDS:0);
  const ctx=new OfflineAudioContext(2,Math.max(1,Math.ceil(total*RATE)),RATE);
  let offset=0,hasAudio=false;
  for(const shot of shots){
    const blob=shot.blob?await resolve(shot.blob):null;
    if(!blob)throw Error("An uploaded clip is missing.");
    const input=openVideo(blob);
    try{
      const track=await input.getPrimaryVideoTrack();
      if(!track)throw Error("An uploaded clip has no picture.");
      const first=(await track.getFirstTimestamp())+(shot.sourceStart??0);
      const sound=await input.getPrimaryAudioTrack();
      if(sound){
        if(!(await sound.canDecode()))throw Error("The uploaded audio cannot be decoded.");
        hasAudio=true;
        for await(const {buffer,timestamp} of new AudioBufferSink(sound).buffers(first,first+shot.seconds)){
          const from=Math.max(0,first-timestamp);
          const at=Math.max(0,timestamp-first);
          const length=Math.min(buffer.duration-from,shot.seconds-at);
          if(length>0){
            const node=new AudioBufferSourceNode(ctx,{buffer});
            node.connect(new GainNode(ctx,{gain:volumeOf(doc.audioMix?.source)*volumeOf(shot.sourceGain)})).connect(ctx.destination);node.start(offset+at,from,length);
          }
        }
      }
    }finally{input.dispose();}
    offset+=shot.seconds;
  }
  // Sound effects sit over the clip's own sound, at their own level.
  const effects=cues(doc);
  for(const {at,sound} of effects){
    const data=synth(sound,RATE),buffer=ctx.createBuffer(1,data.length,RATE);
    buffer.getChannelData(0).set(data);
    const node=new AudioBufferSourceNode(ctx,{buffer});
    node.connect(ctx.destination);node.start(at);
  }
  return hasAudio||effects.length?ctx.startRendering():null;
}

// Phones run only a few video decoders at once (an iPhone answers "Decoder failure" past that), so everything that
// decodes a clip takes its turn: the render, the timeline pictures and the checks that look at the video.
let turn: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(job: () => Promise<T>): Promise<T> {
  const run = turn.then(job, job);
  turn = run.catch(() => {});
  return run;
}
type Local = { resolve: BlobReader; imported: boolean; hands?: boolean };
export function exportVideo(doc: Doc, size: Size, onProgress: (n: number) => void, local?: Local): Promise<Blob> {
  return oneAtATime(async () => {
    for (let tries = 1; ; tries++) {
      const opened: Input[] = [];
      try { return await renderVideo(doc, size, onProgress, opened, local); }
      catch (e) {
        if (!/decod/i.test(e instanceof Error ? e.message : String(e))) throw e;
        if (tries > 1) throw new Error("Your phone couldn’t read this video. Close other apps and tabs, then try again.");
        await new Promise((r) => setTimeout(r, 800));
      } finally { opened.forEach((input) => input.dispose()); }
    }
  });
}
async function renderVideo(doc: Doc, size: Size, onProgress: (n: number) => void, opened: Input[], local?: Local): Promise<Blob> {
  await loadFonts();
  const w = OUT;
  // Video encoders need even sides.
  const h = Math.round((OUT * heightOf(size)) / 200) * 2;
  const videoConfig = { width: w, height: h };
  const audioConfig = { numberOfChannels: 2, sampleRate: RATE };
  // Prefer H.264/AAC. On browsers without AAC, export a correctly identified WebM rather than MP4/Opus.
  const compatible = !!local || !!doc.productOverlay || !!doc.uploadedVideo;
  let webm = compatible && !(await getFirstEncodableAudioCodec(["aac"], audioConfig));
  let codec = typeof VideoEncoder === "undefined" ? null : await getFirstEncodableVideoCodec(webm ? ["vp9", "vp8"] : compatible ? ["avc"] : ["avc", "hevc", "vp9"], videoConfig);
  if(!codec&&compatible&&!webm&&typeof VideoEncoder!=="undefined"){webm=true;codec=await getFirstEncodableVideoCodec(["vp9","vp8"],videoConfig);}
  if (!codec) throw new Error("This browser can't save videos. Update it, or use Chrome or Safari on a newer phone or computer.");
  const c = canvasOf(w, h);
  const pen = c.getContext("2d")!;
  const assets = await stillAssets(doc, local?.resolve);
  if (doc.productOverlay && (!assets.product || doc.media?.kind !== "video" || !doc.shots || doc.shots.length < 3 || doc.shots.length > 5 || doc.shots.some(s => !s.voice)))
    throw Error("Missing product photo or narration. Reopen the project before exporting.");
  const target = new BufferTarget();
  const output = new Output({ format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" }), target });

  // A product video plays its shots in order, each with its caption. A single clip is one shot without one.
  const parts = doc.media?.kind !== "video" ? [] : doc.shots?.length ? doc.shots.map((s) => ({ blob: s.blob, words: s.words as string | undefined })) : [{ blob: doc.media.blob, words: undefined }];
  const clips = await Promise.all(parts.map(async (p) => (p.blob ? await loadMedia(()=>(local?.resolve ?? getBlob)(p.blob!)) : null)));
  if (clips.some((c) => !c)) throw new Error("A video clip is missing from this browser.");
  const source = new CanvasSource(c, { codec, quality: QUALITY_HIGH });
  output.addVideoTrack(source, { frameRate: FPS });
  if (clips.length) {
    const inputs = await Promise.all(clips.map(async (clip, i) => {
      const s = doc.shots?.[i];
      if (doc.productOverlay && (s?.view === "product" || (s?.view === "in-hand" && (!s.moving || s.originalFallback)))) {
        if (!assets.inserts?.[i]) throw Error("Shot " + (i + 1) + " is missing its product image.");
        return { track: null, sound: null, first: 0, length: s.seconds };
      }
      const input = openVideo(clip!);
      opened.push(input);
      const track = await input.getPrimaryVideoTrack();
      if (!track || !(await track.canDecode())) throw new Error("This browser can't open the video clip.");
      const sound = await input.getPrimaryAudioTrack();
      const first = await track.getFirstTimestamp();
      const length = (await track.computeDuration()) - first;
      if (doc.productOverlay && s?.heard && (!Number.isFinite(length) || length + 0.25 < s.heard))
        throw Error("Shot " + (i + 1) + " ends before the narration. Regenerate only this shot.");
      return { track, sound: sound && (await sound.canDecode()) ? sound : null, first, length };
    }));
    // A video with its own voice or music plays to its own timeline: each shot lasts its planned length, holding its
    // last frame if the clip is shorter, and the sound is the mix. Otherwise sound comes from the shots, in the
    // first shot's format, and a shot in another format stays quiet.
    const imported = !!local?.imported && !!doc.shots?.length;
    const mixTimeline = (hasSound(doc) || imported || doc.uploadedVideo) && !!doc.shots?.length;
    const timed = (mixTimeline || !!doc.editedTimeline) && !!doc.shots?.length;
    let mixed: AudioBuffer | null = doc.uploadedVideo ? await uploadedSound(doc,local?.resolve) : mixTimeline && !imported ? await mixSound(doc) : null;
    if (imported) {
      const hands = local?.hands;
      const duration = doc.shots!.reduce((n, s) => n + s.seconds, endsWithCard(doc) ? END_SECONDS : 0);
      const ctx = new OfflineAudioContext(2, Math.ceil(duration * RATE), RATE);
      let offset = 0;
      for (const [n, shot] of inputs.entries()) {
        // The silent cutaway shares the second presenter's audio timeline.
        if (hands && n === 1) continue;
        const seconds = hands ? 15 : doc.shots![n].seconds;
        if (shot.length + 0.08 < seconds) throw Error("Clip " + (n + 1) + " is shorter than its planned shot.");
        if (shot.sound) {
          for await (const { buffer, timestamp } of new AudioBufferSink(shot.sound).buffers(shot.first, shot.first + seconds)) {
            const from = Math.max(0, shot.first - timestamp);
            const at = Math.max(0, timestamp - shot.first);
            const length = Math.min(buffer.duration - from, seconds - at);
            if (length > 0) {
              const node = new AudioBufferSourceNode(ctx, { buffer });
              node.connect(ctx.destination);
              node.start(offset + at, from, length);
            }
          }
        }
        offset += seconds;
      }
      if (inputs.some(i => i.sound)) mixed = await ctx.startRendering();
      if (doc.importedDemo) {
        for (const [i, start] of (hands ? [0, 15] : [0, 9, 18]).entries()) {
          const end = start + (hands ? 15 : 9);
          if (!mixed || ![0, 1].some(channel => voicePresent(mixed!.getChannelData(channel).subarray(start * RATE, end * RATE), RATE)))
            throw Error("Check the audio in presenter take " + (i + 1) + ". Speech is missing or interrupted.");
        }
      }
    }
    if (timed) inputs.forEach((i, n) => (i.length = doc.shots![n].seconds));
    const heard = mixTimeline ? null : (inputs.find((i) => i.sound)?.sound ?? null);
    const shape = mixed ?? heard;
    const soundCodec = shape ? await getFirstEncodableAudioCodec(compatible ? (webm ? ["opus"] : ["aac"]) : ["aac", "opus"], { numberOfChannels: shape.numberOfChannels, sampleRate: shape.sampleRate }) : null;
    if (shape && !soundCodec) throw Error("This browser cannot encode the audio. Try another browser.");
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
    // An edit style paints its own words, so it replaces the plain captions.
    const styled = styleOf(doc) ? stylist(c, doc, size) : null;
    const look = camera();
    const paint = async (n: number, t: number, assets: Assets) => {
      const shot = doc.shots?.[n];
      if (assets.media) assets = { ...assets, media: look(assets.media, shot, t) };
      if (styled) await styled(assets, n, t);
      else draw(pen, w, doc, size, assets, { index: n, time: t, caption: words(n, t) });
      drawPop(pen, c.width, c.height, doc, shot, t);
    };
    const words = (n: number, t: number) => (doc.shots?.[n] ? captionAt(doc.shots[n], t) : parts[n].words);
    for (const [n, { track, first, length: own }] of inputs.entries()) {
      if (!track) {
        for (let frame = 0; frame < Math.round(own * FPS); frame++) {
          const t = frame / FPS;
          await paint(n, t, assets);
          await source.add(offset + t, 1 / FPS);
          if (frame % 10 === 0) onProgress(((offset + t) / total) * 0.9);
        }
        offset += own;
        continue;
      }
      let held: HTMLCanvasElement | OffscreenCanvas | null = null;
      let next = 0;
      const skip = local?.hands && n === 2 ? 6 : (doc.shots?.[n]?.sourceStart??0);
      // Only this shot's part of the clip is decoded, not the whole file up to it.
      for await (const frame of new CanvasSink(track, { poolSize: 2 }).canvases(timed ? first + skip : undefined, timed ? first + skip + own : undefined)) {
        if (frame.timestamp + frame.duration <= first + skip + 0.0001) continue;
        const t = Math.max(0, frame.timestamp - first - skip);
        if (timed && t >= own - 0.001) break;
        at = offset + t;
        held = frame.canvas;
        const media = { source: frame.canvas, w: frame.canvas.width, h: frame.canvas.height };
        await paint(n, t, { ...assets, media });
        if (ending && n === inputs.length - 1) {
          last ??= canvasOf(frame.canvas.width, frame.canvas.height);
          last.getContext("2d")!.drawImage(frame.canvas, 0, 0);
        }
        const length = timed ? Math.min(frame.duration, own - t) : frame.duration;
        await source.add(at, length);
        next = t + length;
        onProgress((at / total) * 0.9);
      }
      if (!held && doc.productOverlay) throw Error("Presenter shot has no decodable frames.");
      // A clip shorter than its shot holds its last frame for the rest.
      if (timed && held) {
        const media = { source: held, w: held.width, h: held.height };
        for (let t = next; t < own - 0.001; t += 1 / FPS) {
          at = offset + t;
          await paint(n, t, { ...assets, media });
          await source.add(at, Math.min(1 / FPS, own - t));
        }
      }
      offset += own;
    }
    if (ending) {
      const from = timed ? length : Math.max(at + 1 / FPS, length);
      const still = { ...assets, media: last ? { source: last, w: last.width, h: last.height } : assets.media };
      const final = styled ? canvasOf(w, h) : null;
      final?.getContext("2d")!.drawImage(c, 0, 0);
      for (let i = 0; i < END_SECONDS * FPS; i++) {
        const t = i / FPS;
        drawEnding(pen, w, doc, size, still, assets, t, parts.at(-1)?.words, final);
        await source.add(from + t, 1 / FPS);
        if (i % 6 === 0) {
          onProgress(((length + t) / total) * 0.9);
          await new Promise((r) => setTimeout(r));
        }
      }
    }
    if (audio && mixed) await audio.add(mixed);
    else if (audio && heard) {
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
  const result = new Blob([target.buffer!], { type: webm ? "video/webm" : "video/mp4" });
  if (doc.shots?.length && !local && hasSound(doc)) {
    const check = await inspectVideo(result);
    const problem=exportIssue(doc.productOverlay && doc.handsOn && !doc.editedTimeline ? 30 : timeline(doc).total,check.seconds,true,check.audio);
    if (problem) throw Error(problem);
  }
  return result;
}

/** Small local timeline thumbnail, decoded from the actual source at the edit in-point. */
export function videoThumbnail(blob:Blob,start=0):Promise<Blob>{return oneAtATime(()=>thumbnailOf(blob,start));}
async function thumbnailOf(blob:Blob,start:number):Promise<Blob>{
  if(blob.type.startsWith("image/"))return blob;
  const input=openVideo(blob);
  try{
    const track=await input.getPrimaryVideoTrack();
    if(!track||!(await track.canDecode()))throw Error("No thumbnail");
    const frame=await new CanvasSink(track,{poolSize:1}).getCanvas((await track.getFirstTimestamp())+start);
    if(!frame)throw Error("No thumbnail frame");
    const scale=Math.min(1,160/Math.max(frame.canvas.width,frame.canvas.height));
    const c=canvasOf(Math.max(1,Math.round(frame.canvas.width*scale)),Math.max(1,Math.round(frame.canvas.height*scale)));
    c.getContext("2d")!.drawImage(frame.canvas,0,0,c.width,c.height);
    return toBlob(c,"image/jpeg",.8);
  }finally{input.dispose();}
}

/** One scene's picture at a moment, for previewing edit styles on the person's own clip. */
export function sceneAssets(doc:Doc,index:number,time:number):Promise<Assets>{return oneAtATime(()=>assetsOfScene(doc,index,time));}
async function assetsOfScene(doc:Doc,index:number,time:number):Promise<Assets>{
  const assets=await stillAssets(doc);
  const shot=doc.shots?.[index];
  const blob=shot?.blob?await getBlob(shot.blob):null;
  if(!blob||assets.inserts?.[index]||blob.type.startsWith("image/"))return assets;
  const input=openVideo(blob);
  try{
    const track=await input.getPrimaryVideoTrack();
    if(!track||!(await track.canDecode()))return assets;
    const frame=await new CanvasSink(track,{poolSize:1}).getCanvas((await track.getFirstTimestamp())+(shot?.sourceStart??0)+time);
    if(!frame)return assets;
    const copy=canvasOf(frame.canvas.width,frame.canvas.height);
    copy.getContext("2d")!.drawImage(frame.canvas,0,0);
    return {...assets,media:{source:copy,w:copy.width,h:copy.height}};
  }finally{input.dispose();}
}

/** The uploaded clips' own sound as one channel at 16 kHz, at full volume whatever the mixer says. */
export async function clipSound(doc:Doc):Promise<AudioBuffer|null>{
  const plain={...doc,ending:false,audioMix:undefined,shots:doc.shots?.map(s=>({...s,sourceGain:undefined}))};
  const sound=await uploadedSound(plain);
  if(!sound)return null;
  const ctx=new OfflineAudioContext(1,Math.max(1,Math.ceil(sound.duration*16000)),16000);
  const node=new AudioBufferSourceNode(ctx,{buffer:sound});
  node.connect(ctx.destination);node.start();
  const small=await ctx.startRendering();
  const data=small.getChannelData(0);
  let loud=0;for(let i=0;i<data.length;i+=7)loud=Math.max(loud,Math.abs(data[i]));
  return loud<0.01?null:small;
}
/** The uploaded clips' own speech as one small file, for writing captions. */
export async function speechOf(doc:Doc):Promise<Blob|null>{
  const small=await clipSound(doc);
  return small?wav(small):null;
}
/** Small pictures of the uploaded video every half second, on the video's timeline, for checks that look at it. */
export function looksOf(doc:Doc,every=0.5):Promise<{at:number;frame:ImageData}[]>{return oneAtATime(()=>looksAt(doc,every));}
async function looksAt(doc:Doc,every:number):Promise<{at:number;frame:ImageData}[]>{
  const looks:{at:number;frame:ImageData}[]=[];
  let from=0;
  for(const shot of doc.shots??[]){
    const at=from;from+=shot.seconds;
    const blob=shot.blob?await getBlob(shot.blob):null;
    if(!blob||blob.type.startsWith("image/"))continue;
    const input=openVideo(blob);
    try{
      const track=await input.getPrimaryVideoTrack();
      if(!track||!(await track.canDecode()))continue;
      const first=await track.getFirstTimestamp();
      const sink=new CanvasSink(track,{width:96,height:Math.max(1,Math.round(96*track.displayHeight/Math.max(1,track.displayWidth))),fit:"fill",poolSize:1});
      for(let t=0.1;t<shot.seconds&&looks.length<120;t+=every){
        const frame=await sink.getCanvas(first+(shot.sourceStart??0)+t);
        if(!frame)continue;
        const c=frame.canvas as HTMLCanvasElement|OffscreenCanvas;
        const pen=c.getContext("2d") as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D|null;
        if(pen)looks.push({at:at+t,frame:pen.getImageData(0,0,c.width,c.height)});
      }
    }finally{input.dispose();}
  }
  return looks;
}
/** JPEG frames of the uploaded video at these times on its timeline, about 384 pixels across, for the AI to look at. */
export function stillsAt(doc:Doc,times:number[],width=384):Promise<{at:number;jpeg:string}[]>{return oneAtATime(()=>jpegsAt(doc,times,width));}
async function jpegsAt(doc:Doc,times:number[],width:number):Promise<{at:number;jpeg:string}[]>{
  const out:{at:number;jpeg:string}[]=[];
  let from=0;
  for(const shot of doc.shots??[]){
    const at=from;from+=shot.seconds;
    const here=times.filter(t=>t>=at&&t<at+shot.seconds);
    const blob=here.length&&shot.blob?await getBlob(shot.blob):null;
    if(!blob||blob.type.startsWith("image/"))continue;
    const input=openVideo(blob);
    try{
      const track=await input.getPrimaryVideoTrack();
      if(!track||!(await track.canDecode()))continue;
      const first=await track.getFirstTimestamp();
      const sink=new CanvasSink(track,{width,height:Math.max(1,Math.round(width*track.displayHeight/Math.max(1,track.displayWidth))),fit:"fill",poolSize:1});
      for(const t of here){
        const frame=await sink.getCanvas(first+(shot.sourceStart??0)+t-at);
        if(!frame)continue;
        const c=canvasOf(frame.canvas.width,frame.canvas.height);
        c.getContext("2d")!.drawImage(frame.canvas as CanvasImageSource,0,0);
        const jpeg=await toBlob(c,"image/jpeg",.7);
        const bytes=new Uint8Array(await jpeg.arrayBuffer());
        let bin="";for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192));
        out.push({at:t,jpeg:btoa(bin)});
      }
    }finally{input.dispose();}
  }
  return out;
}
