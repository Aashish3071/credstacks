import {imageSizes,newDoc,type Size} from "./doc";

/** Keep uploads aligned with the existing private-file quota and mobile render budget. */
export const MAX_CLIPS=5;
export const MAX_FILE_BYTES=50*1024*1024;
export const MAX_TOTAL_BYTES=100*1024*1024;
export const MAX_DURATION=60;
export function uploadIssue(files:readonly {name:string;type:string;size:number}[]){
  if(!files.length||files.length>MAX_CLIPS)return "Choose one to five MP4 clips.";
  if(files.some(f=>!(/\.mp4$/i.test(f.name)&&(f.type==="video/mp4"||!f.type))||f.size<=0||f.size>MAX_FILE_BYTES))return "Choose MP4 files up to 50 MB each.";
  if(files.reduce((n,f)=>n+f.size,0)>MAX_TOTAL_BYTES)return "Choose up to 100 MB of video in total.";
  return "";
}
export function uploadSize(width:number,height:number):Size{
  return [...imageSizes].sort((a,b)=>Math.abs(Math.log(a.h/100/(height/width)))-Math.abs(Math.log(b.h/100/(height/width))))[0].id;
}
export function uploadedDoc(clips:readonly {blob:string;seconds:number}[],poster:string){
  if(!clips.length||clips.length>MAX_CLIPS||clips.some(s=>!Number.isFinite(s.seconds)||s.seconds<1)||clips.reduce((n,s)=>n+s.seconds,0)>MAX_DURATION)throw Error("Choose up to 60 seconds of video in total.");
  return {...newDoc({name:"",headline:"",detail:"",cta:"",layout:"overlay",font:"sans",main:"#111111",on:"#ffffff",logo:null,media:{kind:"video",blob:clips[0].blob,poster}}),
    uploadedVideo:true,editedTimeline:true,ending:false,shots:clips.map(s=>({...s,words:"",moving:true}))};
}
