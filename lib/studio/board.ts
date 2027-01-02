// The rules behind the storyboard page and the My ads filters. Nothing here talks to a server.
import { applyAvatar } from "./avatar";
import { pace } from "./intelligence";
import { honest } from "./planner";
import type { Project } from "./project";
import type { Pack } from "./recipes";
import { readConcept, spoken, type Concept, type Shot } from "./story";
import type { Item } from "./store";
import { talks } from "./ugc";

export type Kind = "static" | "video" | "ugc" | "edit";
export const kindLabels: Record<Kind, string> = { static: "Static", video: "Product video", ugc: "UGC", edit: "Edited" };
// An edited video is a clip the person uploaded, or a copy they saved from the video editor.
export function kindOf(item: Pick<Item, "kind" | "parentId" | "doc">): Kind {
  if (item.kind === "image") return "static";
  if (item.doc.uploadedVideo || item.parentId) return "edit";
  return item.doc.handsOn ? "ugc" : "video";
}

export const madeFrom = (p: Project, items: Item[]) => items.find((i) => i.id === p.item || i.project === p.id);
// Storyboards nobody has pressed Generate on. One whose video was deleted is finished, so it isn't offered again.
export const unfinished = (plans: Project[], items: Item[]) => plans.filter((p) => !p.item && !madeFrom(p, items));

export const isUgc = (pack: Pack) => pack.adType === "ugc";

// Reads the chosen idea the same way the server does, and says what to fix when it can't be filmed.
export function checked(concept: Concept, pack: Pack): Concept {
  const ugc = isUgc(pack);
  if (ugc && (concept.presenter?.trim().length ?? 0) < 20) throw Error("Describe the avatar in at least 20 characters, or pick one.");
  const read = readConcept(concept, pack, undefined, { voice: true, presenter: true });
  if (!read) throw Error(ugc ? "Keep at least one scene where the avatar talks and one where the product is used." : "Describe the action and place in every scene.");
  if (ugc && concept.cta !== undefined && read.cta !== concept.cta.trim()) throw Error("Check the end card words. Use the ad’s language, up to 35 characters, and only facts you gave.");
  return read;
}

// Puts one changed scene into an idea, at the place the person chose.
export function withScene(concept: Concept, pack: Pack, index: number, position: number, scene: Shot): Concept {
  const ugc = isUgc(pack);
  const line = scene.line?.trim() ? spoken(scene.line, pack) : undefined;
  if (line === null || (!line && (ugc || concept.shots[index].line)))
    throw Error("Write up to 24 words in the ad’s language. Use only facts you gave, and no personal reviews.");
  const words = ugc ? line!.slice(0, 70) : honest(scene.words, pack);
  if (!words) throw Error("Check the words on screen. Use the ad’s language, 4 to 70 characters, and only facts you gave.");
  if (scene.action.trim().length < 15 || scene.setting.trim().length < 15) throw Error("Describe what happens and where in at least 15 characters each.");
  if (ugc && (scene.camera?.trim().length ?? 0) < 8) throw Error("Describe the camera in at least 8 characters.");
  const rest = concept.shots.filter((_, i) => i !== index);
  rest.splice(position, 0, { ...scene, line, words, ...(ugc && { talk: talks(scene.view) }) });
  const shots = ugc ? pace(rest) : rest;
  // Previews show the old scene, and the opening words belong to whichever scene is now first.
  const opening = index === 0 || position === 0;
  const first = shots[0];
  const hook = ugc ? (first.line ?? first.words).split(/\s+/).slice(0, 8).join(" ").slice(0, 70) : first.words;
  return { ...concept, shots, frames: undefined, ...(opening && { hook, preview: undefined }) };
}

// New ideas with the avatar the person already has.
export const sameAvatar = (ideas: Concept[], now: Concept): Concept[] => ideas.map((idea) =>
  !now.presenter || (!now.reuse && now.creator && idea.creator === now.creator) ? idea
    : { ...applyAvatar(idea, now.reuse ? { kind: "saved", name: "", itemId: now.reuse, description: now.presenter, voice: now.voice }
      : now.creator ? { kind: "preset", name: now.creator, description: now.presenter, voice: now.voice ?? "female" }
      : { kind: "custom", name: "", description: now.presenter, voice: now.voice ?? "female" }), delivery: now.delivery });
