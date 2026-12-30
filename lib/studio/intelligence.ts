import type { Concept, Shot } from "./story";
import { similar } from "./creative";

export const cast = {
  Maya: "Adult brunette with a loose bun and a white cotton T-shirt.",
  Zoe: "Adult woman with short dark curls and a denim shirt.",
  Daniel: "Adult man with short brown hair, stubble and a sage green tee.",
};
export type Creator = keyof typeof cast;
export const creatorNames = Object.keys(cast) as Creator[];
export function isCreator(name:unknown): name is Creator {
  return typeof name==="string" && Object.hasOwn(cast,name);
}

// Only selected work from this product and account is supplied by the caller.
export function fingerprint(c:Concept) {
  return {
    hook:c.hook, opening:c.shots[0].line, setting:c.shots[0].setting.slice(0,85),
    creator:c.creator ?? c.presenter?.slice(0,75),
    sequence:c.shots.map(s=>s.view).join("/"),
    cameras:c.shots.map(s=>s.camera?.slice(0,60)).join(" / "),
    demo:c.shots.find(s=>s.view==="application")?.action.slice(0,110),
    pacing:c.shots.map(s=>s.seconds).join("/"), music:c.music?.slice(0,40)
  };
}
export type Signature = ReturnType<typeof fingerprint>;
export function repeats(a:Signature,b:Signature) {
  if (similar(a.hook,b.hook) || similar(a.opening??"",b.opening??"")) return true;
  return a.sequence===b.sequence && similar(a.cameras,b.cameras) && similar(a.demo??"",b.demo??"");
}
export function rankIdeas(plans:Concept[], history:Signature[]) {
  const score = (p:Concept) => {
    const a=fingerprint(p);
    return history.reduce((total,b)=>total+Number(a.sequence===b.sequence)*2+
      Number(a.creator===b.creator)+Number(a.pacing===b.pacing)+Number(similar(a.setting,b.setting))+
      Number(similar(a.music??"",b.music??""))+Number(similar(a.cameras,b.cameras))*2+
      Number(similar(a.demo??"",b.demo??""))*2,0);
  };
  return [...plans].sort((a,b)=>score(a)-score(b));
}

// Allocate exactly 27 spoken seconds plus the real product end card.
export function pace(shots:Shot[]) {
  if(shots.length<3 || shots.length>5) throw new RangeError("Choose three to five scenes.");
  const duration=shots.map(s=>Math.max(4,Math.min(12,Math.round(s.seconds)||6)));
  let diff=27-duration.reduce((a,b)=>a+b,0);
  while(diff){
    const i=duration.indexOf(diff>0?Math.min(...duration):Math.max(...duration));
    duration[i]+=Math.sign(diff);
    diff-=Math.sign(diff);
  }
  return shots.map((s,i)=>({...s,seconds:duration[i]}));
}
