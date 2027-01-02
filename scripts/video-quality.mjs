import {spawnSync} from "node:child_process";
import {statSync} from "node:fs";
import {resolve} from "node:path";

const [file,...args]=process.argv.slice(2);
if(!file||args.some(a=>a!=="--bloodshot"&&!a.startsWith("--expected="))){
  console.error("Usage: node scripts/video-quality.mjs <local MP4> [--expected=1,2] [--bloodshot]");
  process.exit(2);
}
const path=resolve(file);
if(!statSync(path).isFile())throw Error("Expected a local video file");
function run(bin,argv){
  const result=spawnSync(bin,argv,{encoding:"utf8",timeout:120000,maxBuffer:16*1024*1024});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error(bin+" exited "+result.status+": "+result.stderr.slice(-1500));
  return result;
}
const probe=JSON.parse(run("ffprobe",["-v","error","-show_streams","-show_format","-of","json",path]).stdout);
const video=probe.streams.find(s=>s.codec_type==="video");
const audio=probe.streams.find(s=>s.codec_type==="audio");
if(!video)throw Error("No video stream");
const [numerator,denominator]=video.avg_frame_rate.split("/").map(Number);
const fps=numerator/denominator;
if(!Number.isFinite(fps)||fps<=0)throw Error("Invalid frame rate");
run("ffmpeg",["-v","error","-xerror","-i",path,"-map","0:v","-map","0:a?","-f","null","-"]);
const detection=run("ffmpeg",["-hide_banner","-i",path,"-an","-vf","select='gt(scene,0.3)',showinfo","-f","null","-"]);
const cuts=[...detection.stderr.matchAll(/pts_time:([\d.]+)/g)].map(m=>Number(m[1]));
const expected=(args.find(a=>a.startsWith("--expected="))?.slice(11)||"").split(",").filter(Boolean).map(Number);
if(expected.some(n=>!Number.isFinite(n)||n<0))throw Error("Invalid expected cut time");
const missing=(found)=>expected.filter(t=>!found.some(c=>Math.abs(c-t)<=1/fps+.001));
const report={duration:Number(probe.format.duration),width:video.width,height:video.height,fps,videoCodec:video.codec_name,audioCodec:audio?.codec_name??null,decoded:true,ffmpegCuts:cuts,expected,missing:missing(cuts)};
let failures=report.missing.length;
if(args.includes("--bloodshot")){
  const result=JSON.parse(run(process.env.BLOODSHOT_BIN||"bloodshot",["project","landmarks",path,"--rate",String(Math.round(fps))]).stdout);
  if(!Array.isArray(result.cuts))throw Error("Bloodshot did not return a cuts array");
  const picture=result.cuts.filter(c=>c.kind==="picture").map(c=>Number(c.seconds));
  if(picture.some(n=>!Number.isFinite(n)))throw Error("Invalid Bloodshot cut");
  report.bloodshot={pictureCuts:picture,missing:missing(picture),otherLandmarks:result.cuts.length-picture.length,peakDbfs:result.peak_dbfs??null,rmsDbfs:result.rms_dbfs??null,silences:Array.isArray(result.silences)?result.silences.map(s=>({start:Number(s.start_seconds),end:Number(s.end_seconds)})):[]};
  failures+=report.bloodshot.missing.length;
}
console.log(JSON.stringify(report,null,2));
if(failures)process.exitCode=1;
