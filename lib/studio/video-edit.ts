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
  return {...doc,editedTimeline:true,shots:doc.shots.map((s,i)=>i===index?{...s,words:words.slice(0,200),timedCaptions:false}:s)};
}
export function minShotSeconds(shot:Shot):number{
  // No trim is possible for a voiced shot without measured speech length.
  if(shot.voice && (!Number.isFinite(shot.heard)||!shot.heard||shot.heard<=0))return shot.seconds;
  return Math.min(shot.seconds,Math.max(1,Math.ceil(((shot.heard??0)+.1)*30)/30));
}
export function trimShot(doc:Doc,index:number,seconds:number,max:number):Doc{
  const shot=doc.shots?.[index];
  if(!shot||!Number.isFinite(seconds)||!Number.isFinite(max)||max<minShotSeconds(shot)||seconds<minShotSeconds(shot)-.0001||seconds>max+.0001)return doc;
  return {...doc,editedTimeline:true,shots:doc.shots!.map((s,i)=>{if(i!==index)return s;const length=Math.min(max,Math.max(minShotSeconds(s),Math.round(seconds*30)/30));return {...s,seconds:length,...(s.timedCaptions&&{cues:s.cues?.filter(c=>c.at<length).map(c=>({...c,until:Math.min(length,c.until??length)}))})};})};
}
export function timelineSeconds(doc:Doc){return (doc.shots??[]).reduce((n,s)=>n+s.seconds,0)+(doc.media?.kind==="video"&&doc.ending!==false?3:0);}

/** Non-destructive split of uploaded media, keeping source timestamps. */
export function splitShot(doc:Doc,index:number,at:number):Doc {
  const s=doc.shots?.[index];
  if(!doc.uploadedVideo||!s||s.timedCaptions||!Number.isFinite(at)||at<1||s.seconds-at<1||doc.shots!.length>=30)return doc;
  const cut=Math.round(at*1000)/1000;
  return {...doc,editedTimeline:true,shots:doc.shots!.flatMap((shot,i)=>i===index?[{...shot,seconds:cut},{...shot,sourceStart:(shot.sourceStart??0)+cut,seconds:shot.seconds-cut}]:[shot])};
}
export function volumeOf(value:number|undefined){return value===undefined||!Number.isFinite(value)?1:Math.max(0,Math.min(1,value));}
export function audioLevel(doc:Doc,track:"source"|"voice"|"music",value:number):Doc{
  if(!Number.isFinite(value))return doc;
  return {...doc,editedTimeline:true,audioMix:{...doc.audioMix,[track]:volumeOf(value)}};
}
export function clipLevel(doc:Doc,i:number,value:number):Doc{
  if(!doc.uploadedVideo||!doc.shots?.[i]||!Number.isFinite(value))return doc;
  return {...doc,editedTimeline:true,shots:doc.shots.map((s,j)=>j===i?{...s,sourceGain:volumeOf(value)}:s)};
}
export function editCommand(doc:Doc,index:number,prompt:string):{doc:Doc;message:string}{
  const input=prompt.trim(), cmd=input.toLowerCase();
  let next=doc;
  const split=cmd.match(/^split(?: clip)? at (\d+(?:\.\d+)?)\s*(?:s|seconds?)?$/);
  const trim=cmd.match(/^trim(?: clip)? to (\d+(?:\.\d+)?)\s*(?:s|seconds?)?$/);
  const level=cmd.match(/^(?:set )?(source|voice|music)(?: audio| volume)? (?:to )?(\d{1,3})%$/);
  const cap=input.match(/^caption\s*:\s*(.+)$/i);
  if(split)next=splitShot(doc,index,Number(split[1]));
  else if(trim)next=trimShot(doc,index,Number(trim[1]),doc.shots?.[index]?.seconds??0);
  else if(level&&Number(level[2])<=100)next=audioLevel(doc,level[1] as "source"|"voice"|"music",Number(level[2])/100);
  else if(cap)next=shotCaption(doc,index,cap[1]);
  else if(cmd==="mute source audio")next=audioLevel(doc,"source",0);
  else if(cmd==="mute music")next=audioLevel(doc,"music",0);
  else return {doc,message:"Try: Split at 5 seconds, Trim to 10 seconds, Caption: your text, Source volume to 50%, or Mute music. No AI credits."};
  return {doc:next,message:next===doc?"That edit is not available for the selected scene.":"Applied. Review the preview; Undo restores the previous edit."};
}

export type CaptionCue={at:number;until?:number;text:string};
export function applyCues(doc:Doc,index:number,cues:CaptionCue[]):Doc{
 const shot=doc.shots?.[index];if(!shot||!Array.isArray(cues)||!cues.length||cues.length>150)return doc;
 const clean=cues.map(c=>({at:c.at,until:c.until??shot.seconds,text:c.text.trim().slice(0,200)}));
 if(clean.some((c,i)=>!Number.isFinite(c.at)||!Number.isFinite(c.until)||c.at<0||c.until<=c.at||c.until>shot.seconds+.001||!c.text||(i>0&&clean[i-1].until>c.at+.001)))return doc;
 return {...doc,editedTimeline:true,shots:doc.shots!.map((s,i)=>i===index?{...s,timedCaptions:true,words:clean.map(c=>c.text).join(" ").slice(0,200),cues:clean}:s)};
}
export function wordCues(words:{text:string;start:number;end:number}[],seconds:number):CaptionCue[]{
 const clean=words.filter(w=>typeof w.text==="string"&&w.text.trim()&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.end>w.start&&w.start>=0&&w.start<seconds).sort((a,b)=>a.start-b.start);
 const groups:CaptionCue[]=[];
 for(let i=0;i<clean.length;i+=4){const g=clean.slice(i,i+4),at=g[0].start,until=Math.min(seconds,g.at(-1)!.end,clean[i+4]?.start??seconds);if(until>at)groups.push({at,until,text:g.map(w=>w.text).join(" ")});}
 return groups.slice(0,150);
}
