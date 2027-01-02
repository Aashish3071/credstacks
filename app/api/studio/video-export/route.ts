import {get,put} from "@vercel/blob";
import {randomBytes} from "node:crypto";
import {join} from "node:path";
import {whoIs,readData,isId,filePath} from "@/lib/studio/server";
import {Shown,answerError} from "@/lib/studio/providers";
import {nativeVideo} from "@/lib/studio/native-video.mjs";
export const runtime="nodejs";
export const maxDuration=180;
export async function POST(req:Request){
 try{
  const {pool,user}=await whoIs(req);
  const data=await readData(req);
  if(!isId(data.id))throw new Shown("Choose a saved video.",400);
  const id=data.id,convert=data.review!==true;
  const client=await pool.connect();
  try{
   await client.query("begin");
   await client.query("select pg_advisory_xact_lock(hashtext($1))",["video-export:"+user]);
   const {rows}=await client.query("select count(*)::int as daily, count(*) filter (where created_at>now()-interval '2 minutes')::int as recent from studio_usage where user_id=$1 and reason='video-export' and created_at>now()-interval '1 day'",[user]);
   if(rows[0].daily>=20||rows[0].recent>=2)throw new Shown("Video export limit reached. Try again later.",429);
   await client.query("insert into studio_usage (user_id,kind,amount,reason,job_id) values ($1,'credit',0,'video-export',$2)",[user,randomBytes(12).toString("hex")]);
   await client.query("commit");
  }catch(e){await client.query("rollback");throw e;}finally{client.release();}
  const source=await get(filePath(user,id),{access:"private"});
  if(source?.statusCode!==200||!["video/webm","video/mp4"].includes(source.blob.contentType))throw new Shown("The video is not in your account.",404);
  const bytes=new Uint8Array(await new Response(source.stream).arrayBuffer());
  const ffmpeg=process.env.FFMPEG_BIN||join(process.cwd(),"node_modules","ffmpeg-static",process.platform==="win32"?"ffmpeg.exe":"ffmpeg");
  let result;
  try{result=await nativeVideo(bytes,{ffmpeg,bloodshot:process.env.BLOODSHOT_BIN,convert});}catch(err){console.error("native export failed",err instanceof Error?err.message.slice(0,150):"unknown");throw new Shown("The MP4 conversion or quality check failed. Your original is safe.",422);}
  if(!result.file)return Response.json({report:result.report});
  const output=randomBytes(12).toString("hex");
  await pool.query("insert into studio_files (user_id,id) values ($1,$2)",[user,output]);
  await put(filePath(user,output),result.file,{access:"private",contentType:"video/mp4",addRandomSuffix:false});
  return Response.json({id:output,report:result.report});
 }catch(e){return answerError(e);}
}
