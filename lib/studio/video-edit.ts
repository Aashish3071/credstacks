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
// A minute of fast speech in one clip fits.
export const MAX_CAPTION=1500;
export function shotCaption(doc:Doc,index:number,input:string):Doc{
  const shot=doc.shots?.[index];
  if(!shot||!doc.shots)return doc;
  const words=input.slice(0,MAX_CAPTION);
  // Fixing a word heard wrongly in an uploaded clip keeps the measured timing, as long as the number of words is the same.
  const said=words.split(/\s+/).filter(Boolean);
  if(doc.uploadedVideo&&shot.cues?.length&&shot.words===shot.line&&said.length===count(shot.cues)){
    let used=0;
    const line=said.join(" "),cues=shot.cues.map(c=>({...c,text:said.slice(used,used+=count([c])).join(" ")}));
    return {...doc,editedTimeline:true,shots:doc.shots.map((s,i)=>i===index?{...s,words:line,line,cues}:s)};
  }
  return {...doc,editedTimeline:true,shots:doc.shots.map((s,i)=>i===index?{...s,words}:s)};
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

const count=(cues:{text:string}[])=>cues.reduce((n,c)=>n+c.text.split(/\s+/).filter(Boolean).length,0);
// Captions written from speech stay with the half they are heard in.
function splitWords(shot:Shot,cut:number):[Partial<Shot>,Partial<Shot>]{
  if(!shot.cues?.length||shot.words!==shot.line)return [{},{}];
  const half=(cues:NonNullable<Shot["cues"]>)=>{const line=cues.map(c=>c.text).join(" ");return {words:line,line,cues};};
  return [half(shot.cues.filter(c=>c.at<cut)),half(shot.cues.filter(c=>c.at>=cut).map(c=>({...c,at:c.at-cut,...(c.until===undefined?{}:{until:c.until-cut})})))];
}
/** Non-destructive split of uploaded media, keeping source timestamps. */
export function splitShot(doc:Doc,index:number,at:number):Doc {
  const s=doc.shots?.[index];
  if(!doc.uploadedVideo||!s||!Number.isFinite(at)||at<1||s.seconds-at<1||doc.shots!.length>=30)return doc;
  const cut=Math.round(at*1000)/1000;
  const [before,after]=splitWords(s,cut);
  return {...doc,editedTimeline:true,shots:doc.shots!.flatMap((shot,i)=>i===index?[{...shot,...before,seconds:cut},{...shot,...after,...(shot.fx&&{fx:{...shot.fx,pop:undefined,popAt:undefined,sound:"none" as const}}),sourceStart:(shot.sourceStart??0)+cut,seconds:shot.seconds-cut}]:[shot])};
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
