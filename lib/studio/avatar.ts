import type { Concept, Voice } from "./story";
import type { Creator } from "./intelligence";

export type AvatarChoice =
  | { kind:"preset"; name:Creator; description:string; voice:Voice }
  | { kind:"saved"; name:string; itemId:string; description:string; voice?:Voice }
  | { kind:"custom"; name:string; description:string; voice:Voice };

export function avatarDirection(avatar:AvatarChoice):string {
  return "Use this fictional adult presenter: "+avatar.description+
    (avatar.voice ? ". Voice: "+avatar.voice : "")+
    ". Direct this person for the current brief; do not copy a previous ad's setting, framing or visual treatment.";
}
export function applyAvatar(concept:Concept, avatar:AvatarChoice):Concept {
  // All old visual references belong to the previous casting decision.
  const {creator, reuse, preview, holding, frames, ...rest}=concept;
  void creator; void reuse; void preview; void holding; void frames;
  return {...rest,presenter:avatar.description,voice:avatar.voice??concept.voice,
    ...(avatar.kind==="preset"?{creator:avatar.name}:avatar.kind==="saved"?{reuse:avatar.itemId}:{})};
}
