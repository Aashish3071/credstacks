import {
  experimental_getVideoStatus as getVideoStatus, experimental_startVideo as startVideoJob,
  generateImage, generateSpeech, generateText, transcribe,
} from "ai";
import { clipLength, isVideoModel, models, type VideoModel } from "./routing";
import { note } from "./usage";

// The AI behind the studio. Pictures, video, voice and music go through Vercel AI Gateway and are paid from its credits;
// planning, checks and speech to words use FreeModel when its key is set (see below).
// Runs on the server only. People never bring their own keys.

export type ProviderId = "gateway";
export type JobState = { status: "working" | "ready" } | { status: "failed"; error: string };
export type Photo = { type: string; bytes: ArrayBuffer };
// One spoken word and when it is heard, in seconds from the start of the line.
export type Word = { text: string; start: number; end: number };
// A file the video model may look at or listen to. Video requests are small, so files are lent by a short-lived address.
export type Lent = { url: string; type: string };

// An error whose message is safe and useful to show to the person.
export class Shown extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

export const notAvailable = () => new Shown("AI ads aren’t available right now. Please try again later.", 503);

// On Vercel the project signs in to the gateway by itself. Anywhere else it needs a key. STUDIO_AI_OFF=1 stops all AI spending.
export const aiOn = () => process.env.STUDIO_AI_OFF !== "1" && !!(process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL);

export function answerError(err: unknown) {
  if (err instanceof Shown) return Response.json({ error: err.message }, { status: err.status });
  console.error("studio request failed:", err instanceof Error ? err.message : err);
  return Response.json({ error: "The AI service didn't answer. Please try again." }, { status: 502 });
}

// Turns a failed call into words. An empty balance or a refused key is ours to fix, so the person only hears that it isn't available.
export function explain(err: unknown): Shown {
  if (err instanceof Shown) return err;
  const status = Number((err as { statusCode?: unknown } | null)?.statusCode) || 0;
  console.error(`AI Gateway failed${status ? ` (${status})` : ""}:`, err instanceof Error ? err.message.slice(0, 300) : "unknown");
  if ([401, 402, 403].includes(status)) return new Shown("AI ads aren’t available right now. Please try again later.", 402);
  if (status === 429) return new Shown("The AI service is busy right now. Wait a minute, then try again.", 429);
  if (status === 400 || status === 422) return new Shown("The AI service refused this request. Change the wording or the photo, then try again.");
  return new Shown("The AI service had a problem. Please try again.", 503);
}

// One request, never repeated by itself: a request that timed out may already have been charged.
async function ask<T extends { providerMetadata?: unknown }>(model: string, call: () => Promise<T>, status: "ok" | "started" = "ok"): Promise<T> {
  if (!aiOn()) throw notAvailable();
  try {
    const result = await call();
    note(model, status, result.providerMetadata);
    return result;
  } catch (err) {
    note(model, "failed");
    throw explain(err);
  }
}
const within = (ms: number) => ({ maxRetries: 0, abortSignal: AbortSignal.timeout(ms) });

// FreeModel (freemodel.in) does every AI task that isn't a picture or a video: planning, checks, speech to words and
// video analysis, on the owner's key. Vercel AI Gateway stays as the backup when the key is missing or FreeModel fails.
const FM = "https://freemodel.in/v1";
const fmKey = () => (process.env.STUDIO_AI_OFF === "1" ? "" : process.env.FREEMODEL_API_KEY?.trim() ?? "");
export const freeModelOn = () => !!fmKey();
const fmText = () => process.env.FREEMODEL_TEXT_MODEL?.trim() || "gpt-6.2-astra";
const fmWords = () => process.env.FREEMODEL_WORDS_MODEL?.trim() || "whisper-1";
async function fm(path: string, init: RequestInit, ms: number): Promise<Response> {
  const res = await fetch(FM + path, { ...init, headers: { Authorization: `Bearer ${fmKey()}`, ...init.headers }, signal: AbortSignal.timeout(ms) });
  if (!res.ok) { note("freemodel" + path, "failed"); throw Object.assign(new Error(`FreeModel ${res.status}`), { statusCode: res.status }); }
  note("freemodel" + path, "ok");
  return res;
}
const dataUrl = (p: Photo) => `data:${p.type};base64,${Buffer.from(p.bytes).toString("base64")}`;
const jsonIn = (text: string) => text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
async function fmThink(rules: string, question: string, photos: Photo[]): Promise<string> {
  const res = await fm("/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: fmText(), response_format: { type: "json_object" }, messages: [
      { role: "system", content: rules },
      { role: "user", content: [{ type: "text", text: question }, ...photos.map((p) => ({ type: "image_url", image_url: { url: dataUrl(p) } }))] },
    ] }),
  }, 60_000);
  return jsonIn(String((await res.json())?.choices?.[0]?.message?.content ?? ""));
}

// Reads pictures, and a clip when given one, and answers with JSON. The caller checks what comes back.
// A whole clip still goes to the gateway: FreeModel reads pictures, not video files.
export async function think(rules: string, question: string, photos: Photo[], video?: Uint8Array): Promise<string> {
  if (!video && freeModelOn()) {
    const json = await fmThink(rules, question, photos).catch((err) => { console.error("FreeModel planning failed, using the gateway:", err instanceof Error ? err.message : err); return ""; });
    if (json) return json;
  }
  const { text } = await ask(models.vision, () => generateText({
    model: models.vision,
    instructions: rules,
    messages: [{ role: "user", content: [
      { type: "text", text: question },
      ...photos.map((p) => ({ type: "file" as const, data: new Uint8Array(p.bytes), mediaType: p.type })),
      ...(video ? [{ type: "file" as const, data: video, mediaType: "video/mp4" }] : []),
    ] }],
    ...within(video ? 90_000 : 60_000),
  }));
  const json = jsonIn(text);
  if (!json) throw new Shown("The planning service returned no answer.");
  return json;
}

// Makes a tall picture (2:3), from the photos in the order given.
export async function image(prompt: string, photos: Photo[] = [], signal: AbortSignal = AbortSignal.timeout(200_000), size:"1024x1536"|"1024x1280"|"1024x1024"|"864x1536"|"1712x896"="1024x1536"): Promise<Uint8Array> {
  const result = await ask(models.image, () => generateImage({
    model: models.image,
    prompt: photos.length ? { text: prompt, images: photos.map((p) => new Uint8Array(p.bytes)) } : prompt,
    size,
    providerOptions: { meta: { outputFormat: "jpeg" } },
    maxRetries: 0,
    abortSignal: signal,
  }));
  return result.image.uint8Array;
}

type Film = { model: VideoModel; prompt: string; seconds: number; first?: Lent; last?: Lent; references?: Lent[] };
// Starts a clip and gives back its job name. The presenter model takes references, the product model takes frames.
export async function startVideo({ model, prompt, seconds, first, last, references }: Film): Promise<string> {
  const { operation } = await ask(model, () => startVideoJob({
    model, prompt, duration: clipLength(seconds),
    ...(model === models.presenter
      ? { generateAudio: true, aspectRatio: "9:16" as const, inputReferences: references?.map((r) => ({ data: r.url, mediaType: r.type })), providerOptions: { heygen: { resolution: "768p" } } }
      : { frameImages: [
          ...(first ? [{ image: first.url, frameType: "first_frame" as const }] : []),
          ...(last ? [{ image: last.url, frameType: "last_frame" as const }] : []),
        ], providerOptions: { minimax: { resolution: "768P" } } }),
    ...within(90_000),
  }), "started");
  const id = (operation as { gatewayJobId?: unknown } | null)?.gatewayJobId;
  if (typeof id !== "string" || !JOB.test(id)) throw new Shown("The video service sent an unexpected answer. Please try again.");
  return id;
}

const JOB = /^[A-Za-z0-9_-]{6,200}$/;
async function look(model: unknown, job: string) {
  if (!isVideoModel(model) || !JOB.test(job)) throw new Shown("That video job isn’t valid.", 400);
  if (!aiOn()) throw notAvailable();
  try {
    return await getVideoStatus(model, { operation: { gatewayJobId: job }, ...within(30_000) });
  } catch (err) {
    throw explain(err);
  }
}
export async function videoState(model: unknown, job: string): Promise<JobState> {
  const state = await look(model, job);
  if (state.status === "completed") {
    note(String(model), "ok", state.providerMetadata);
    return { status: "ready" };
  }
  if (state.status !== "error") return { status: "working" };
  console.error("video failed:", String(state.error).slice(0, 300));
  return { status: "failed", error: "The video service couldn’t make this shot. Please try again." };
}
export async function videoFile(model: unknown, job: string): Promise<Uint8Array> {
  const state = await look(model, job);
  const video = state.status === "completed" ? state.videos[0] : undefined;
  if (video?.type === "base64") return Buffer.from(video.data, "base64");
  if (video?.type === "binary") return video.data;
  if (video?.type !== "url" || !video.url.startsWith("https://")) throw new Shown("The finished clip is missing. Please try again.");
  const res = await fetch(video.url, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Shown("The finished clip couldn’t be downloaded. Please try again.");
  return new Uint8Array(await res.arrayBuffer());
}

// ElevenLabs voice IDs: Sarah and Brian. STUDIO_VOICE_FEMALE and STUDIO_VOICE_MALE can set others, such as Indian voices.
export const voiceOf = (v: "female" | "male") =>
  v === "male" ? process.env.STUDIO_VOICE_MALE?.trim() || "nPczCjzI2devNBz1zWJE" : process.env.STUDIO_VOICE_FEMALE?.trim() || "EXAVITQu4vr4xnSDxMaL";
export async function speak(text: string, voice: string, language: string): Promise<Uint8Array> {
  const { audio } = await ask(models.voice, () => generateSpeech({ model: models.voice, text, voice, language, outputFormat: "mp3", ...within(60_000) }));
  if (!audio.uint8Array.length) throw new Shown("The voice came back empty. Please try again.");
  return audio.uint8Array;
}
export async function music(prompt: string, seconds: number): Promise<Uint8Array> {
  const { audio } = await ask(models.music, () => generateSpeech({
    model: models.music, text: prompt, providerOptions: { elevenlabs: { musicLengthMs: Math.max(10, Math.ceil(seconds)) * 1000 } }, ...within(180_000),
  }));
  return audio.uint8Array;
}
// When each word is heard. Captions still work without it, so a failure only means less exact timing.
export async function hear(audio: Uint8Array): Promise<Word[]> {
  if (freeModelOn()) {
    try {
      const form = new FormData();
      form.set("file", new Blob([new Uint8Array(audio)], { type: "audio/wav" }), "speech.wav");
      form.set("model", fmWords());
      form.set("response_format", "verbose_json");
      form.append("timestamp_granularities[]", "word");
      form.append("timestamp_granularities[]", "segment");
      const body = await (await fm("/audio/transcriptions", { method: "POST", body: form }, 40_000)).json();
      const list: { word?: string; text?: string; start?: number; end?: number }[] = body?.words?.length ? body.words : body?.segments ?? [];
      const words = list.map((w) => ({ text: String(w.word ?? w.text ?? "").trim(), start: Number(w.start), end: Number(w.end) }))
        .filter((w) => w.text && Number.isFinite(w.start) && w.end >= w.start);
      if (words.length) return words;
    } catch (err) { console.error("FreeModel speech to words failed, using the gateway:", err instanceof Error ? err.message : err); }
  }
  try {
    const { words, segments } = await ask(models.words, () => transcribe({ model: models.words, audio, providerOptions: { openai: { timestampGranularities: ["word"] } }, ...within(40_000) }));
    return (words?.length ? words : segments).map((w) => ({ text: w.text.trim(), start: w.startSecond, end: w.endSecond }))
      .filter((w) => w.text && Number.isFinite(w.start) && w.end >= w.start);
  } catch {
    return [];
  }
}

const MAX_PHOTO = 4_000_000;
export async function readPhoto(form: FormData): Promise<Photo | null> {
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Shown("Use a JPG, PNG or WebP photo.", 400);
  if (file.size > MAX_PHOTO) throw new Shown("That photo is too large.", 400);
  return { type: file.type, bytes: await file.arrayBuffer() };
}
