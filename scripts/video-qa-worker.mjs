import {createServer} from "node:http";
import {timingSafeEqual} from "node:crypto";
import {nativeVideo} from "../lib/studio/native-video.mjs";
const secret=process.env.VIDEO_QA_WORKER_TOKEN;
if(!secret||secret.length<32)throw Error("Set a private worker token of at least 32 characters.");
const key=Buffer.from("Bearer "+secret);
const max=50*1024*1024;
let running=false;
const send=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify(data));};
const server=createServer(async(req,res)=>{
 if(req.method!=="POST"||req.url!=="/review")return send(res,404,{error:"Not found"});
 const auth=Buffer.from(req.headers.authorization??"");
 if(auth.length!==key.length||!timingSafeEqual(auth,key))return send(res,401,{error:"Unauthorized"});
 if(running)return send(res,429,{error:"Worker busy"});
 if(Number(req.headers["content-length"]??0)>max)return send(res,413,{error:"Video too large"});
 running=true;
 try{
  const parts=[];let length=0;
  for await(const part of req){length+=part.length;if(length>max){res.writeHead(413);res.end();req.destroy();return;}parts.push(part);}
  const result=await nativeVideo(Buffer.concat(parts),{convert:false,ffmpeg:process.env.FFMPEG_BIN||"ffmpeg",bloodshot:process.env.BLOODSHOT_BIN||"bloodshot"});
  send(res,200,result.report);
 }catch{send(res,422,{error:"Video could not be analyzed"});}
 finally{running=false;}
});
server.requestTimeout=120000;server.headersTimeout=10000;server.listen(Number(process.env.PORT||8080),"0.0.0.0");
