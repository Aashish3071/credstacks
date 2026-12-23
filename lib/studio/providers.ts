// The AI services behind the studio. Each one has the same jobs, so a service can be swapped
// without touching the rest of the app. Runs on the server only.
import { cookies } from "next/headers";

export type ProviderId = "freemodel" | "fal";
export type JobState = { status: "working" | "ready" } | { status: "failed"; error: string };

export type Photo = { type: string; bytes: ArrayBuffer };

type Provider = {
  check(key: string): Promise<void>;
  // Reads pictures and answers in words. The engine asks for JSON and checks what comes back.
  think(key: string, rules: string, ask: string, photos: Photo[]): Promise<string>;
  image(key: string, prompt: string, photo: Photo | null, signal?: AbortSignal): Promise<Response | Uint8Array<ArrayBuffer>>;
  startVideo(key: string, prompt: string, photo: Photo): Promise<string>;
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
export const cookieName = (id: ProviderId) => `cs_key_${id}`;

export async function pick(id: unknown): Promise<{ provider: Provider; key: string }> {
  if (!isProvider(id)) throw new Shown("Choose an AI service.", 400);
  const key = (await cookies()).get(cookieName(id))?.value;
  if (!key) throw new Shown("Connect a key for this AI service first.", 401);
  return { provider: providers[id], key };
}

// The keys this person has connected, for the engine. They stay in memory and are never saved or logged.
export type Keys = Partial<Record<ProviderId, string>>;
export async function theirKeys(): Promise<Keys> {
  const jar = await cookies();
  return Object.fromEntries(providerIds.flatMap((id) => (jar.get(cookieName(id))?.value ? [[id, jar.get(cookieName(id))!.value]] : [])));
}
// Our own keys, used when an ad comes out of the account's allowance. The first one set is tried first.
export function ourKeys(): Keys {
  const { FREEMODEL_API_KEY: freemodel, FAL_KEY: fal } = process.env;
  return { ...(freemodel && { freemodel }), ...(fal && { fal }) };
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
  if (res.status === 401) throw new Shown(`${name} didn't accept the key. Check it and connect it again.`, 401);
  if (res.status === 402) throw new Shown(`Your ${name} balance is too low. Add credit there, then try again.`, 402);
  if (res.status === 429) throw new Shown(`${name} is limiting requests right now. Wait a minute, then try again.`, 429);
  if (res.status >= 500) throw new Shown(`${name} had a problem (${res.status}). Please try again.`, 503);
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
const FAL_VIDEO = "minimax/h3-max";
const falFile = async (url: unknown) => {
  const at = new URL(String(url));
  if (at.protocol !== "https:" || !/(^|\.)fal\.(media|ai|run)$/.test(at.hostname)) throw new Shown("fal.ai sent back an unexpected file address.");
  const res = await fetch(at, { signal: slow() });
  if (!res.ok) throw new Shown("The finished file couldn't be downloaded from fal.ai. Please try again.");
  return res;
};
const fal: Provider = {
  // fal has no free call that tests a key, so only its shape is checked here.
  async check(key) {
    if (!/^[^\s:]+:[^\s:]+$/.test(key)) throw new Shown("A fal.ai key has two parts joined by a colon. Copy the whole key.", 400);
  },
  async think(key, rules, ask, photos) {
    const res = await fetch("https://fal.run/openrouter/router/vision", {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "google/gemini-3.8-flash", system_prompt: rules, prompt: ask, image_urls: photos.map(dataUrl) }),
      signal: reading(),
    });
    if (!res.ok) await explain(res, "fal.ai");
    return String((await res.json())?.output ?? "");
  },
  async image(key, prompt, photo, signal = slow()) {
    const res = await fetch(`https://fal.run/google/nano-banana-2.1${photo ? "/edit" : ""}`, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, aspect_ratio: "2:3", output_format: "jpeg", ...(photo && { image_urls: [dataUrl(photo)] }) }),
      signal,
    });
    if (!res.ok) await explain(res, "fal.ai");
    return falFile((await res.json())?.images?.[0]?.url);
  },
  async startVideo(key, prompt, photo) {
    const res = await fetch(`https://queue.fal.run/${FAL_VIDEO}/image-to-video`, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, image_url: dataUrl(photo), duration: 5, resolution: "768P" }),
      signal: slow(),
    });
    if (!res.ok) await explain(res, "fal.ai");
    return safeJob(String((await res.json())?.request_id));
  },
  async videoState(key, job) {
    const res = await fetch(`https://queue.fal.run/${FAL_VIDEO}/requests/${safeJob(job)}/status`, { headers: { Authorization: `Key ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "fal.ai");
    const body = await res.json();
    if (body?.error) return { status: "failed", error: String(body.error).slice(0, 200) };
    return { status: body?.status === "COMPLETED" ? "ready" : "working" };
  },
  async videoFile(key, job) {
    const res = await fetch(`https://queue.fal.run/${FAL_VIDEO}/requests/${safeJob(job)}`, { headers: { Authorization: `Key ${key}` }, signal: quick() });
    if (!res.ok) await explain(res, "fal.ai");
    return falFile((await res.json())?.video?.url);
  },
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
