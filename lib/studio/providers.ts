import { measured } from "./usage";
import { videoModels, visionModel, type ImageRoute, type VideoRoute } from "./routing";

// The AI services behind the studio. Each one has the same jobs, so a service can be swapped
// without touching the rest of the app. Runs on the server only. Credstacks pays for every request with its own keys,
// which are set in Vercel. People never bring their own.

export type ProviderId = "freemodel" | "fal";
export type JobState = { status: "working" | "ready" } | { status: "failed"; error: string };

export type Photo = { type: string; bytes: ArrayBuffer };
// A sound file, sent the same way as a photo.
export type Sound = Photo;
// One spoken word and when it is heard, in seconds from the start of the line.
export type Word = { text: string; start: number; end: number };

type Provider = {
  check(key: string): Promise<void>;
  // Reads pictures and answers in words. The engine asks for JSON and checks what comes back.
  think(key: string, rules: string, ask: string, photos: Photo[]): Promise<string>;
  image(key: string, prompt: string, photo: Photo | null, signal?: AbortSignal, route?: ImageRoute, identity?: Photo, vertical?: boolean): Promise<Response | Uint8Array<ArrayBuffer>>;
  // first is the opening frame. Services that can also take a last frame end the clip on it.
  // speech: a spoken line the person on screen says, lips in time with it. Only services with talk can take it.
  startVideo(key: string, prompt: string, first: Photo, last?: Photo, seconds?: number, speech?: Sound, route?: VideoRoute): Promise<string>;
  // Voices and music. Services without them leave them out.
  speak?(key: string, text: string, voice: string, lang: string): Promise<{ audio: Uint8Array; words: Word[] }>;
  music?(key: string, prompt: string, seconds: number): Promise<Uint8Array>;
  talk?: boolean;
  videoState(key: string, job: string): Promise<JobState>;
  videoFile(key: string, job: string): Promise<Response>;
};

// An error whose message is safe and useful to show to the person.
export class Shown extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

const providerIds: ProviderId[] = ["freemodel", "fal"];
export const isProvider = (v: unknown): v is ProviderId => providerIds.includes(v as ProviderId);
export const notAvailable = () => new Shown("AI ads aren’t available right now. Please try again later.", 503);

// Keep legacy keys available to poll previously submitted jobs.
export type Keys = Partial<Record<ProviderId, string>>;
export function ourKeys(): Keys {
  const freemodel = process.env.FREEMODEL_API_KEY?.trim();
  const fal = process.env.FAL_KEY?.trim() || process.env.FAL_API_KEY?.trim();
  return { ...(fal && { fal }), ...(freemodel && { freemodel }) };
}

export function answerError(err: unknown) {
  if (err instanceof Shown) return Response.json({ error: err.message }, { status: err.status });
  console.error("studio request failed:", err instanceof Error ? err.message : err);
  return Response.json({ error: "The AI service didn't answer. Please try again." }, { status: 502 });
}

// Turns a failed answer from a service into words. The service's own message is kept, because it often says what to fix.
async function explain(res: Response, name: string): Promise<never> {
  const text = await res.text().catch(() => "");
  let said = "";
  try {
    const body = JSON.parse(text);
    const found = body?.error?.message ?? body?.error ?? body?.detail?.[0]?.msg ?? body?.detail ?? body?.message;
    if (typeof found === "string") said = found.slice(0, 200);
  } catch {}
  console.error(`${name} answered ${res.status}: ${said}`);
  // A refused key or an empty balance is ours to fix, so the person only hears that it isn't available.
  if (res.status === 401 || res.status === 402) throw new Shown("AI ads aren’t available right now. Please try again later.", res.status);
  if (res.status === 429) throw new Shown("The AI service is busy right now. Wait a minute, then try again.", 429);
  if (res.status >= 500) throw new Shown(`The AI service had a problem (${res.status}). Please try again.`, 503);
  throw new Shown(said ? `${name} couldn't make this: ${said}` : `${name} had a problem (${res.status}). Please try again.`);
}

const quick = () => AbortSignal.timeout(30_000);
const slow = () => AbortSignal.timeout(280_000);
const reading = () => AbortSignal.timeout(40_000);
const dataUrl = (p: Photo) => `data:${p.type};base64,${Buffer.from(p.bytes).toString("base64")}`;
const JOB = /^[A-Za-z0-9_-]{6,120}$/;
const safeJob = (job: string) => {
  if (!JOB.test(job)) throw new Shown("That video job isn't valid.", 400);
  return job;
};

const FM = "https://freemodel.in/v1";
const freemodel: Provider = {
  async check(key) {
    const res = await fetch(`${FM}/models`, { headers: { Authorization: `Bearer ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "FreeModel");
  },
  async think(key, rules, ask, photos) {
    const res = await fetch(`${FM}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-6.2-astra",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: rules },
          { role: "user", content: [{ type: "text", text: ask }, ...photos.map((p) => ({ type: "image_url", image_url: { url: dataUrl(p) } }))] },
        ],
      }),
      signal: reading(),
    });
    if (!res.ok) await explain(res, "FreeModel");
    return String((await res.json())?.choices?.[0]?.message?.content ?? "");
  },
  async image(key, prompt, photo, signal = slow()) {
    const auth = { Authorization: `Bearer ${key}` };
    const fields = { model: "sunburst-2.5", prompt, size: "1024x1536" };
    let res: Response;
    if (photo) {
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.set(k, v);
      form.set("image", new Blob([photo.bytes], { type: photo.type }), "photo.jpg");
      res = await fetch(`${FM}/images/edits`, { method: "POST", headers: auth, body: form, signal });
    } else {
      res = await fetch(`${FM}/images/generations`, {
        method: "POST",
        headers: { ...auth, "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, n: 1 }),
        signal,
      });
    }
    if (!res.ok) await explain(res, "FreeModel");
    const image = (await res.json())?.data?.[0];
    if (typeof image?.b64_json === "string") return new Uint8Array(Buffer.from(image.b64_json, "base64"));
    if (typeof image?.url === "string" && new URL(image.url).protocol === "https:") return fetch(image.url, { signal: quick() });
    throw new Shown("FreeModel sent back no picture. Please try again.");
  },
  // FreeModel takes no last frame, so the studio fades the clip into the end card instead.
  async startVideo(key, prompt, photo) {
    const res = await fetch(`${FM}/videos`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "veo-3.1", prompt, size: "720x1280", input_reference: dataUrl(photo) }),
      signal: slow(),
    });
    if (!res.ok) await explain(res, "FreeModel");
    return safeJob(String((await res.json())?.id));
  },
  async videoState(key, job) {
    const res = await fetch(`${FM}/videos/${safeJob(job)}`, { headers: { Authorization: `Bearer ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "FreeModel");
    const body = await res.json();
    if (body?.status === "completed") return { status: "ready" };
    if (body?.status === "failed") return { status: "failed", error: String(body?.error?.message ?? "FreeModel couldn't make this video.").slice(0, 200) };
    return { status: "working" };
  },
  async videoFile(key, job) {
    const res = await fetch(`${FM}/videos/${safeJob(job)}/content`, { headers: { Authorization: `Bearer ${key}` }, signal: slow() });
    if (!res.ok) await explain(res, "FreeModel");
    return res;
  },
};

// fal keeps the job's address under the model's first two path parts.
function queueJob(job: string) {
  const route = job.startsWith("lc_") ? "longcat" : job.startsWith("av_") ? "avatar" : "h3";
  const id = safeJob(route === "h3" ? job : job.slice(3));
  return "https://queue.fal.run/" + videoModels[route].split("/").slice(0,2).join("/") + "/requests/" + id;
}

export async function openRouterVision(key: string, rules: string, ask: string, photos: Photo[], video?: Buffer) {
  const response = await measured("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: visionModel, response_format: { type: "json_object" },
      max_tokens: photos.length > 1 ? 512 : 4096, temperature: photos.length > 1 ? 0 : 0.4,
      messages: [
        { role: "system", content: rules },
        { role: "user", content: [{ type: "text", text: ask }, ...photos.map(p => ({ type: "image_url", image_url: { url: dataUrl(p) } })),
          ...(video ? [{ type: "video_url", video_url: { url: "data:video/mp4;base64," + video.toString("base64") } }] : [])] },
      ],
    }),
    signal: reading(),
  });
  if (!response.ok) throw new Shown("The planning service is unavailable.", response.status);
  const result = await response.json();
  const content = result?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Shown("The planning service returned no answer.");
  return content;
}
const falFile = async (url: unknown) => {
  const at = new URL(String(url));
  if (at.protocol !== "https:" || !/(^|\.)fal\.(media|ai|run)$/.test(at.hostname)) throw new Shown("fal.ai sent back an unexpected file address.");
  const res = await fetch(at, { signal: slow() });
  if (!res.ok) throw new Shown("The finished file couldn't be downloaded from fal.ai. Please try again.");
  return res;
};
// Reads the word timings ElevenLabs returns, whichever shape they come in.
export function readWords(v: unknown): Word[] {
  if (!Array.isArray(v)) return [];
  const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const words: Word[] = [];
  for (const w of v as Record<string, unknown>[]) {
    const text = typeof w?.text === "string" ? w.text : typeof w?.word === "string" ? w.word : null;
    const start = num(w?.start) ?? num(w?.start_time) ?? num(w?.start_s);
    const end = num(w?.end) ?? num(w?.end_time) ?? num(w?.end_s);
    if (text?.trim() && start !== null && end !== null && end >= start) words.push({ text: text.trim(), start, end });
  }
  return words;
}
const bytesOf = async (res: Response) => new Uint8Array(await res.arrayBuffer());

const fal: Provider = {
  talk: true,
  // fal has no free call that tests a key, so only its shape is checked here.
  async check(key) {
    if (!/^[^\s:]+:[^\s:]+$/.test(key)) throw new Shown("A fal.ai key has two parts joined by a colon. Copy the whole key.", 400);
  },
  async think(key, rules, ask, photos) {
    const res = await measured("https://fal.run/openrouter/router/vision", {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: visionModel, system_prompt: rules, prompt: ask, image_urls: photos.map(dataUrl) }),
      signal: reading(),
    });
    if (!res.ok) await explain(res, "fal.ai");
    return String((await res.json())?.output ?? "");
  },
  async image(key, prompt, photo, signal = slow(), route = "nano", identity, vertical = false) {
    const flux = !photo || route === "flux";
    const model = flux ? "fal-ai/flux-2/klein/9b" : "google/nano-banana-2.1";
    const res = await measured("https://fal.run/" + model + (photo ? "/edit" : ""), {
      method: "POST",
      headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt, output_format: "jpeg",
        ...(flux ? { image_size: vertical ? { width: 720, height: 1280 } : { width: 800, height: 1200 } } : { aspect_ratio: vertical ? "9:16" : "2:3" }),
        ...(photo && { image_urls: identity ? [dataUrl(photo), dataUrl(identity)] : [dataUrl(photo)] }),
      }),
      signal,
    });
    if (!res.ok) await explain(res, "fal.ai");
    return falFile((await res.json())?.images?.[0]?.url);
  },
  async startVideo(key, prompt, first, last, seconds = 6, speech, route = "h3") {
    const model = last || (speech && route !== "avatar") || (!speech && route === "avatar") ? "h3" : route;
    const image_url = dataUrl(first);
    const ending = last ? " In the final second settle on the supplied end frame." : "";
    const input = model === "longcat"
      ? { prompt, image_url, num_frames: Math.round(seconds * 30), fps: 30 }
      : model === "avatar"
        ? { prompt, image_url, audio_url: dataUrl(speech!) }
        : { prompt: prompt + ending, image_url, ...(last && { end_image_url: dataUrl(last) }), duration: seconds, resolution: "768P", ...(speech && { target_audio_url: dataUrl(speech) }) };
    const res = await measured("https://queue.fal.run/" + videoModels[model], {
      method: "POST", headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
      body: JSON.stringify(input), signal: slow(),
    });
    if (!res.ok) await explain(res, "fal.ai");
    const id = safeJob(String((await res.json())?.request_id ?? ""));
    // Existing untagged job IDs refer to H3. Use only fixed prefixes in persisted IDs.
    return (model === "longcat" ? "lc_" : model === "avatar" ? "av_" : "") + id;
  },
  async videoState(key, job) {
    const res = await fetch(`${queueJob(job)}/status`, { headers: { Authorization: `Key ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "fal.ai");
    const body = await res.json();
    if (body?.error) return { status: "failed", error: String(body.error).slice(0, 200) };
    return { status: body?.status === "COMPLETED" ? "ready" : "working" };
  },
  async videoFile(key, job) {
    const res = await fetch(`${queueJob(job)}`, { headers: { Authorization: `Key ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "fal.ai");
    return falFile((await res.json())?.video?.url);
  },
};

fal.speak = async (key, text, voice, lang) => {
  const res = await measured("https://fal.run/elevenlabs/tts/eleven-v4", {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice, language_code: lang, output_format: "mp3_44100_128", timestamps: true }),
    signal: reading(),
  });
  if (!res.ok) await explain(res, "fal.ai");
  const body = await res.json();
  return { audio: await bytesOf(await falFile(body?.audio?.url)), words: readWords(body?.timestamps) };
};
fal.music = async (key, prompt, seconds) => {
  const res = await measured("https://fal.run/sonilo/v1.1/text-to-music", {
    method: "POST",
    headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, duration: Math.max(10, Math.ceil(seconds)) }),
    signal: slow(),
  });
  if (!res.ok) await explain(res, "fal.ai");
  const body = await res.json();
  return bytesOf(await falFile(body?.audio?.url ?? body?.audios?.[0]?.url));
};

export const providers: Record<ProviderId, Provider> = { freemodel, fal };

const MAX_PHOTO = 4_000_000;
export async function readPhoto(form: FormData): Promise<Photo | null> {
  const file = form.get("photo");
  if (!(file instanceof File) || !file.size) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Shown("Use a JPG, PNG or WebP photo.", 400);
  if (file.size > MAX_PHOTO) throw new Shown("That photo is too large.", 400);
  return { type: file.type, bytes: await file.arrayBuffer() };
}
