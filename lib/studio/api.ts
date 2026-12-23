// The studio's calls to our own server.
import type { ProviderId } from "./providers";
import type { Brief, Pack } from "./recipes";
import type { Item } from "./store";

export type Keys = Record<ProviderId, boolean>;

async function ok(res: Response): Promise<Response> {
  if (res.ok) return res;
  const body = await res.json().catch(() => null);
  throw new Error(typeof body?.error === "string" ? body.error : "Something went wrong. Please try again.");
}

const reach = (url: string, init?: RequestInit) =>
  fetch(url, init).then(ok, () => {
    throw new Error("Couldn't reach Credstacks. Check your connection and try again.");
  });

function form(provider: ProviderId, brief: Brief, photo: Blob | null) {
  const f = new FormData();
  f.set("provider", provider);
  f.set("brief", JSON.stringify(brief));
  if (photo) f.set("photo", photo, "photo.jpg");
  return f;
}

export const getKeys = async (): Promise<Keys> => (await reach("/api/studio/keys")).json();
export const saveKey = (provider: ProviderId, key: string) =>
  reach("/api/studio/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, key }) });
export const removeKey = (provider: ProviderId) => reach(`/api/studio/keys?provider=${provider}`, { method: "DELETE" });

export const makeImage = async (provider: ProviderId, brief: Brief, photo: Blob | null): Promise<Blob> =>
  (await reach("/api/studio/image", { method: "POST", body: form(provider, brief, photo) })).blob();

export const startVideo = async (provider: ProviderId, brief: Brief, photo: Blob): Promise<string> =>
  (await (await reach("/api/studio/video", { method: "POST", body: form(provider, brief, photo) })).json()).job;

// Packs are made by the engine on our server, so they carry on after this page closes.
export type Left = { on: boolean; image: number; clip: number };
const ask = async (body: object): Promise<Item[]> =>
  (await reach("/api/studio/packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
// The request id lets the server spot the same request sent twice, for example after a dropped connection.
const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const startPack = (pack: Pack, source: ProviderId | "ours") => ask({ ...pack, source, request: requestId() });
export const makeAgain = (id: string) => ask({ again: id });
export const packNews = async (ids: string[]): Promise<{ items: Item[]; left: Left }> => (await reach(`/api/studio/packs?ids=${ids.join(",")}`)).json();

const at = (provider: ProviderId, job: string) => `provider=${provider}&job=${encodeURIComponent(job)}`;
export const videoState = async (provider: ProviderId, job: string): Promise<{ status: "working" | "ready" | "failed"; error?: string }> =>
  (await reach(`/api/studio/video?${at(provider, job)}`)).json();
export const videoFile = async (provider: ProviderId, job: string): Promise<Blob> => {
  const blob = await (await reach(`/api/studio/video/file?${at(provider, job)}`)).blob();
  return new Blob([blob], { type: "video/mp4" });
};
