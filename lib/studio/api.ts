// The studio's calls to our own server.
import type { Brief, Pack } from "./recipes";
import type { Concept } from "./story";
import type { Item } from "./store";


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
// Clears any AI key cookie left from when people brought their own keys.
export const removeKey = async () => void (await fetch("/api/studio/keys", { method: "DELETE" }).catch(() => {}));

export const makeImage = async (brief: Brief, photo: Blob | null): Promise<Blob> =>
  (await reach("/api/studio/image", { method: "POST", body: form(brief, photo) })).blob();

// main is the brand colour the clip's last frame ends on.
export const startVideo = async (brief: Brief, photo: Blob, main: string): Promise<string> => {
  const body = form(brief, photo);
  body.set("main", main);
  return (await (await reach("/api/studio/video", { method: "POST", body })).json()).job;
};

// Packs are made by the engine on our server, so they carry on after this page closes.
// confirm: the free amount starts once they confirm their email.
export type Left = { motion?: boolean; dailyRemaining?: number; on: boolean; image: number; clip: number; confirm: boolean };
const ask = async (body: object): Promise<Item[]> =>
  (await reach("/api/studio/packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
// The request id lets the server spot the same request sent twice, for example after a dropped connection.
const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const startPack = (pack: Pack, request = requestId()) => ask({ ...pack, request });
export const concepts = async (pack: Pack, direction?: string): Promise<Concept[]> =>
  (await (await reach("/api/studio/concepts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({...pack, direction}) })).json()).concepts;
export const replaceShot = (item: Item, index: number) =>
  ask({ replace: item.id, index, expected: item.doc.shots?.[index]?.blob, revision: item.updated });
export const makeAgain = (id: string, expectedClips?:number) => ask({ again: id, expectedClips });
export const packNews = async (ids: string[]): Promise<{ items: Item[]; left: Left }> => (await reach(`/api/studio/packs?ids=${ids.join(",")}`)).json();

export const videoState = async (job: string): Promise<{ status: "working" | "ready" | "failed"; error?: string }> =>
  (await reach(`/api/studio/video?job=${encodeURIComponent(job)}`)).json();
export const videoFile = async (job: string): Promise<Blob> => {
  const blob = await (await reach(`/api/studio/video/file?job=${encodeURIComponent(job)}`)).blob();
  return new Blob([blob], { type: "video/mp4" });
};
