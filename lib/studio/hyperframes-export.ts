import {asEndCard,endsWithCard,hasSound,type Doc,type Size} from "./doc";
import {exportImage,mixSound,uploadedSound} from "./media";
import {getBlob} from "./store";
import {composition,projectZip,wav,type Clip} from "./hyperframes";
import {END_CARD_SECONDS} from "./credits";

export async function hyperframesProject(doc:Doc,size:Size){
  if(!doc.shots?.length||doc.shots.some(s=>!s.blob && !s.originalFallback && s.view!=="product"))throw Error("Finish all shots before exporting a project.");
  const assets:{name:string;data:Blob}[]=[];
  const clips:Clip[]=[];
  for(const [i,s] of doc.shots.entries()){
    const photo=s.originalFallback||s.view==="product";
    const id=s.originalFallback||s.view==="product"?doc.media?.poster:s.blob;
    const b=id?await getBlob(id):null;
    if(!b)throw Error("Missing source for shot "+(i+1));
    const still=!!photo||b.type.startsWith("image/");
    const ext=still?(b.type.includes("png")?"png":b.type.includes("webp")?"webp":"jpg"):(b.type.includes("webm")?"webm":"mp4");
    const file="assets/shot-"+(i+1)+"."+ext;
    assets.push({name:file,data:b});
    clips.push({file,still,seconds:s.seconds,sourceStart:s.sourceStart,crop:doc.uploadedVideo?doc.crop[size]:undefined,words:s.words,heard:s.words===s.line?s.heard:undefined,cues:s.timedCaptions||s.words===s.line?s.cues:undefined});
  }
  if(endsWithCard(doc)){
    const name="assets/end-card.png";assets.push({name,data:await exportImage(asEndCard(doc),size)});
    clips.push({file:name,still:true,seconds:END_CARD_SECONDS});
  }
  const mixed=doc.uploadedVideo?await uploadedSound(doc):hasSound(doc)?await mixSound(doc):null;
  const audio=mixed?"assets/soundtrack.wav":undefined;
  if(audio&&mixed)assets.push({name:audio,data:wav(mixed)});
  const height=size==="9:16"?1920:size==="4:5"?1350:size==="1:1"?1080:566;
  const html=composition(clips,1080,height,audio);
  return {html,assets,width:1080,height};
}
export async function exportHyperframes(doc:Doc,size:Size){
  const {html,assets}=await hyperframesProject(doc,size);
  return projectZip([{name:"index.html",data:new Blob([html],{type:"text/html"})},{name:"README.txt",data:new Blob(["Unzip into a folder. Install HyperFrames using its official documentation, then run npx hyperframes lint and npx hyperframes preview from this folder. Use npx hyperframes render for an MP4. This project contains source shots, a mixed audio track when available, timed captions and the rendered end card. Cuts are editable; the end card and soundtrack are flattened. Review framing and audio before publishing. No provider calls are made by this export. Apache-2.0 upstream: https://github.com/heygen-com/hyperframes\n"])},...assets]);
}

/** Only app-generated escaped HTML and local, revocable object URLs are used. */
export async function previewHyperframes(doc:Doc,size:Size){
  const project=await hyperframesProject(doc,size);
  const urls=project.assets.map(asset=>({name:asset.name,url:URL.createObjectURL(asset.data)}));
  try {
    const html=project.html.replace("<head>",`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; media-src blob:; connect-src 'self' blob: data:; font-src 'self' data:; worker-src blob:">`).replace(/src="(assets\/[a-zA-Z0-9_.-]+)"/g,(_,name:string)=>{
      const entry=urls.find(a=>a.name===name);
      if(!entry)throw Error("Timeline asset unavailable");
      return 'src="'+entry.url+'"';
    }).replace("</head>",'<script src="/vendor/hyperframes/hyperframe.runtime.iife.js"></script></head>');
    return {html,width:project.width,height:project.height,dispose:()=>urls.forEach(a=>URL.revokeObjectURL(a.url))};
  }catch(e){urls.forEach(a=>URL.revokeObjectURL(a.url));throw e;}
}
