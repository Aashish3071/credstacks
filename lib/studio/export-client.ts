import {saveBlob,getBlob} from "./store";
import type {NativeReport} from "./native-video.mjs";
export async function serverVideo(blob:Blob,review=false):Promise<{file:Blob;report:NativeReport}>{
 const id=await saveBlob(blob);
 const res=await fetch("/api/studio/video-export",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,review})});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||"MP4 conversion unavailable.");
 const file=review?blob:await getBlob(data.id);
 if(!file||file.type!=="video/mp4")throw Error("The MP4 file could not be downloaded.");
 return {file,report:data.report};
}
