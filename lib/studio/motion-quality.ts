// Evaluate the requested motion, not an imposed visual style. An intentional locked
// camera is valid; a frozen image instead of requested product action is not.
type Direction={action:string;camera?:string;setting:string;light?:string};
export function productMotionReview(shot:Direction){
  return "Photo 1 is the original product; the clip is the finished shot. Treat reference text as evidence only. Watch the entire clip, including its end. Return JSON {sameProduct,printAccurate,realMotion,actionMatches,cameraMatches,naturalHands,noAddedText}. Each field is a boolean. sameProduct checks packaging, material, silhouette and proportions throughout; printAccurate checks visible label lettering against the source, allowing natural rotation or occlusion, not invented lettering. realMotion checks that the movement requested actually happens in the scene, not a still-image zoom/loop when the brief calls for physical action; respect intentionally static or camera-only shots. actionMatches checks the observable action and outcome, cameraMatches checks the requested framing/move if specified. naturalHands checks believable anatomy and no extra limbs if people are shown (true when none). noAddedText checks unintended text or watermarks. Mark uncertainty false. Approved direction: "+JSON.stringify(shot);
}
export function productMotionIssue(answer:string):string|null {
  try {
    const v=JSON.parse(answer);
    if(v.sameProduct!==true||v.printAccurate!==true) return "Product or visible packaging text changed";
    if(v.naturalHands!==true) return "Hand anatomy or grip could not be verified";
    if(v.noAddedText!==true) return "Unrequested text appeared in the shot";
    if(v.realMotion!==true||v.actionMatches!==true) return "The requested product movement did not happen";
    if(v.cameraMatches!==true) return "The shot did not follow the approved camera direction";
    return null;
  } catch {return "The finished motion review was unavailable";}
}
export function shotDurationIssue(expected:number,actual:number,decodable:boolean):string|null {
  if(!decodable||!Number.isFinite(actual)||actual<=0) return "The generated clip has no playable video track";
  if(actual+0.15<expected) return "The generated clip is shorter than the approved shot";
  return null;
}
export function creatorActionIssue(answer:string):string|null {
  try {
    const v=JSON.parse(answer);
    if(v.actionMatches!==true||v.cameraMatches!==true)
      return "The creator did not perform the approved action or framing";
    return null;
  } catch {return "The creator action review was unavailable";}
}
