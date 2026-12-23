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

function form(brief: Brief, photo: Blob | null) {
  const f = new FormData();
  f.set("brief", JSON.stringify(brief));
  if (photo) f.set("photo", photo, "photo.jpg");
  return f;
}

// Every ad is made with Credstacks' own AI keys and taken from the account's allowance (see packNews' left).
// The calls still accept an AI service first, from when people brought their own keys; it is ignored. Drop it, and
// getKeys / saveKey / removeKey, once the studio no longer uses them.
type Old<T extends unknown[]> = T | [ProviderId, ...T];
const strip = <T extends unknown[]>(args: Old<T>): T => (typeof args[0] === "string" && ["freemodel", "fal"].includes(args[0] as string) ? args.slice(1) : args) as T;
export const getKeys = async (): Promise<Keys> => ({ freemodel: false, fal: false });
export const saveKey = async (..._: unknown[]): Promise<void> => {
  throw new Error("Credstacks uses its own AI keys now, so there is nothing to connect.");
};
// Clears any key cookie left from before.
export const removeKey = async (..._: unknown[]) => void (await fetch("/api/studio/keys", { method: "DELETE" }).catch(() => {}));

export const makeImage = async (...args: Old<[Brief, Blob | null]>): Promise<Blob> => {
  const [brief, photo] = strip(args);
  return (await reach("/api/studio/image", { method: "POST", body: form(brief, photo) })).blob();
};

export const startVideo = async (...args: Old<[Brief, Blob]>): Promise<string> => {
  const [brief, photo] = strip(args);
  return (await (await reach("/api/studio/video", { method: "POST", body: form(brief, photo) })).json()).job;
};

// Packs are made by the engine on our server, so they carry on after this page closes.
export type Left = { on: boolean; image: number; clip: number };
const ask = async (body: object): Promise<Item[]> =>
  (await reach("/api/studio/packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
// The request id lets the server spot the same request sent twice, for example after a dropped connection.
const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const startPack = (pack: Pack, _source?: ProviderId | "ours") => ask({ ...pack, request: requestId() });
export const makeAgain = (id: string) => ask({ again: id });
export const packNews = async (ids: string[]): Promise<{ items: Item[]; left: Left }> => (await reach(`/api/studio/packs?ids=${ids.join(",")}`)).json();

export const videoState = async (...args: Old<[string]>): Promise<{ status: "working" | "ready" | "failed"; error?: string }> =>
  (await reach(`/api/studio/video?job=${encodeURIComponent(strip(args)[0])}`)).json();
export const videoFile = async (...args: Old<[string]>): Promise<Blob> => {
  const blob = await (await reach(`/api/studio/video/file?job=${encodeURIComponent(strip(args)[0])}`)).blob();
  return new Blob([blob], { type: "video/mp4" });
};
