import { readLogoRegions } from "./logo-space";
// The studio's calls to our own server.
import { readRegions } from "./protection";
import type { Brief, Pack } from "./recipes";
import type { Concept } from "./story";
import type { Item } from "./store";
import type { Project } from "./project";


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

// Every AI ad is paid from the account's credits (see packNews' left).
export async function makeImage(brief:Brief,photo:Blob|null,logo?:Blob|null,artwork?:Blob|null) {
  const body=form(brief,photo);
  if(artwork) body.set("artwork",artwork,"artwork.jpg");
  if(logo) body.set("logo",logo,"logo.png");
  const response=await reach("/api/studio/image",{method:"POST",body});
  let boxes:unknown;
  try { boxes=JSON.parse(response.headers.get("X-Studio-Regions") || "[]"); }
  catch { boxes=[]; }
  let markRegions=null;
  try { markRegions=readLogoRegions(JSON.parse(response.headers.get("X-Studio-Mark-Regions")||"null")); } catch { /* unverified */ }
  return {file:await response.blob(),regions:readRegions(boxes),markRegions,unchecked:response.headers.get("X-Studio-Check")==="unchecked"};
}

// main is the brand colour the clip's last frame ends on.
export const startVideo = async (brief: Brief, photo: Blob, main: string): Promise<string> => {
  const body = form(brief, photo);
  body.set("main", main);
  return (await (await reach("/api/studio/video", { method: "POST", body })).json()).job;
};

// Packs are made by the engine on our server, so they carry on after this page closes.
// confirm: the free amount starts once they confirm their email.
export type Left = { dailyRemaining?: number; on: boolean; credit: number; confirm: boolean };
const ask = async (body: object): Promise<Item[]> =>
  (await reach("/api/studio/packs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
// The request id lets the server spot the same request sent twice, for example after a dropped connection.
const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const startPack = (pack: Pack, request = requestId()) => ask({ ...pack, request });
export async function frames(pack:Pack, story:Concept):Promise<string[]> {
  const response=await reach("/api/studio/concepts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...pack,frames:story})});
  return (await response.json()).frames;
}
export const concepts = async (pack: Pack, direction?: string, reuseStyle=false, previews=false): Promise<Concept[]> =>
  (await (await reach("/api/studio/concepts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({...pack, direction, reuseStyle, previews}) })).json()).concepts;
export const replaceShot = (item: Item, index: number) =>
  ask({ replace: item.id, index, expected: item.doc.shots?.[index]?.blob, revision: item.updated });
export const makeAgain = (id: string, expectedCredits?: number) => ask({ again: id, expectedCredits });
export const packNews = async (ids: string[]): Promise<{ items: Item[]; left: Left }> => (await reach(`/api/studio/packs?ids=${ids.join(",")}`)).json();

export const videoState = async (job: string): Promise<{ status: "working" | "ready" | "failed"; error?: string }> =>
  (await reach(`/api/studio/video?job=${encodeURIComponent(job)}`)).json();
export const videoFile = async (job: string): Promise<Blob> => {
  const blob = await (await reach(`/api/studio/video/file?job=${encodeURIComponent(job)}`)).blob();
  return new Blob([blob], { type: "video/mp4" });
};

// The words said in a clip, with when each one is heard.
export async function spokenWords(sound: Blob): Promise<{ text: string; start: number; end: number }[]> {
  const res = await reach("/api/studio/words", { method: "POST", headers: { "Content-Type": "audio/wav" }, body: sound });
  const { words } = await res.json();
  return Array.isArray(words) ? words : [];
}

// Storyboards, saved in the account. With one, saves it. Without, lists them all.
export async function projects(project?: Project): Promise<Project[]> {
  const res = await reach("/api/studio/projects", project
    ? { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(project) }
    : { cache: "no-store" });
  return project ? [] : res.json();
}

// The AI's read of an uploaded clip: words already on screen, a style, and the scenes worth keeping.
export async function lookAt(ask: import("./clip-look").LookAsk): Promise<import("./clip-look").Look> {
  const res = await reach("/api/studio/look", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ask) });
  return res.json();
}
