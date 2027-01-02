import {get} from "@vercel/blob";
import {join} from "node:path";
import {whoIs,readData,isId,filePath} from "@/lib/studio/server";
import {Shown,answerError,think,hear} from "@/lib/studio/providers";
import {countImageRound} from "@/lib/studio/engine";
import {nativeAudio} from "@/lib/studio/native-video.mjs";
export const runtime="nodejs";
export const maxDuration=120;
export async function POST(req:Request){
 try{
  const {user}=await whoIs(req), data=await readData(req);
  if(data.action==="captions"){
   if(!isId(data.id)||typeof data.start!=="number"||typeof data.seconds!=="number")throw new Shown("Select a source clip.",400);
   const source=await get(filePath(user,data.id),{access:"private"});
   if(source?.statusCode!==200||source.blob.contentType!=="video/mp4")throw new Shown("Source clip unavailable.",404);
   const audio=await nativeAudio(new Uint8Array(await new Response(source.stream).arrayBuffer()),data.start,data.seconds,process.env.FFMPEG_BIN||join(process.cwd(),"node_modules","ffmpeg-static","ffmpeg"));
   await countImageRound({user});
   const words=await hear(audio);
   if(!words.length)throw new Shown("No speech was detected or transcription was unavailable.",422);
   return Response.json({words:words.slice(0,500)});
  }
  if(data.action==="reframe"){
   if(!isId(data.id)||!["4:5","9:16","1:1","1.91:1"].includes(String(data.size)))throw new Shown("Select a video frame and format.",400);
   const image=await get(filePath(user,data.id),{access:"private"});
   if(image?.statusCode!==200||image.blob.contentType!=="image/jpeg")throw new Shown("Frame reference unavailable.",404);
   const bytes=await new Response(image.stream).arrayBuffer();
   if(bytes.byteLength>1_000_000)throw new Shown("Frame reference too large.",413);
   await countImageRound({user});
   const answer=await think("Suggest an object-position for cropping a video to the requested format. Preserve the key subject and visible brand/copy as much as possible. Return JSON only with x,y each number 0 to 100 (0 left/top, 100 right/bottom), no extra keys.","Target format: "+data.size,[{type:"image/jpeg",bytes}]);
   let crop;try{crop=JSON.parse(answer.replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g,""));}catch{throw new Shown("No framing suggestion returned.",422);}
   if(!Number.isFinite(crop?.x)||!Number.isFinite(crop?.y)||crop.x<0||crop.x>100||crop.y<0||crop.y>100)throw new Shown("No usable framing suggestion returned.",422);
   return Response.json({crop:{x:crop.x,y:crop.y,zoom:1}});
  }
  if(typeof data.prompt!=="string"||!data.prompt.trim()||data.prompt.length>500)throw new Shown("Describe your edit.",400);
  const seconds=typeof data.seconds==="number"&&Number.isFinite(data.seconds)?Math.max(0,Math.min(60,data.seconds)):0;
  await countImageRound({user});
  const command=await think("Translate the request to one supported timeline command. Return only the command text, no markdown. Supported commands: Split at N seconds; Trim to N seconds; Caption: text; Source volume to N%; Voice volume to N%; Music volume to N%; Mute source audio; Mute music. If impossible return UNSUPPORTED. Never invent a tool, modify the source, or promise an action.","Selected clip length: "+seconds+" seconds. Request: "+data.prompt,[]);
  return Response.json({command:command.trim().slice(0,240)});
 }catch(e){return answerError(e);}
}
