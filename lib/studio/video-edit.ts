import type {Doc,Shot} from "./doc";

// Only edit a completed generated sequence; the original render stays untouched.
// Each shot carries its original clip, narration and word cues through moves.
export function moveShot(doc:Doc,index:number,by:-1|1):Doc {
  const shots=doc.shots;
  const to=index+by;
  if(!shots||index<0||index>=shots.length||to<0||to>=shots.length)return doc;
  const next=[...shots];[next[index],next[to]]=[next[to],next[index]];
  return {...doc,editedTimeline:true,shots:next,media:doc.media&&next[0].blob?{...doc.media,blob:next[0].blob}:doc.media};
}
export function shotCaption(doc:Doc,index:number,words:string):Doc{
  if(!doc.shots?.[index])return doc;
  return {...doc,editedTimeline:true,shots:doc.shots.map((s,i)=>i===index?{...s,words:words.slice(0,200)}:s)};
}
export function minShotSeconds(shot:Shot):number{
  // No trim is possible for a voiced shot without measured speech length.
  if(shot.voice && (!Number.isFinite(shot.heard)||!shot.heard||shot.heard<=0))return shot.seconds;
  return Math.min(shot.seconds,Math.max(1,Math.ceil(((shot.heard??0)+.1)*30)/30));
}
export function trimShot(doc:Doc,index:number,seconds:number,max:number):Doc{
  const shot=doc.shots?.[index];
  if(!shot||!Number.isFinite(seconds)||!Number.isFinite(max)||max<minShotSeconds(shot)||seconds<minShotSeconds(shot)-.0001||seconds>max+.0001)return doc;
  return {...doc,editedTimeline:true,shots:doc.shots!.map((s,i)=>i===index?{...s,seconds:Math.min(max,Math.max(minShotSeconds(s),Math.round(seconds*30)/30))}:s)};
}
export function timelineSeconds(doc:Doc){return (doc.shots??[]).reduce((n,s)=>n+s.seconds,0)+(doc.media?.kind==="video"&&doc.ending!==false?3:0);}
