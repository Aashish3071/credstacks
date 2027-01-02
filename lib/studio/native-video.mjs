import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
const exec=promisify(execFile);
const LIMIT=50*1024*1024;
const run=(bin,args,timeout=90000)=>exec(bin,args,{timeout,maxBuffer:2*1024*1024,windowsHide:true});
export async function nativeVideo(bytes,{ffmpeg="ffmpeg",bloodshot,convert=true}={}){
 if(!bytes.length||bytes.length>LIMIT)throw Error("Video is too large.");
 const dir=await mkdtemp(join(tmpdir(),"cred-video-"));
 try{
  const input=join(dir,"input"),out=join(dir,"output.mp4");
  await writeFile(input,bytes);
  const format=bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3?"matroska":String.fromCharCode(...bytes.subarray(4,8))==="ftyp"?"mov":null;
  if(!format)throw Error("Expected MP4 or WebM.");
  const opening=["-nostdin","-hide_banner","-protocol_whitelist","file,pipe","-f",format,"-threads","2","-i",input];
  // FFmpeg's input probe deliberately exits 1 without an output.
  let probe="";
  try{await run(ffmpeg,opening,15000);}catch(e){probe=String(e.stderr??"");}
  const stamp=probe.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  const duration=stamp?Number(stamp[1])*3600+Number(stamp[2])*60+Number(stamp[3]):0;
  const dimensions=probe.match(/Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b/);
  if(!duration||duration>63.5||!dimensions||Number(dimensions[1])*Number(dimensions[2])>4096*2160)throw Error("Video exceeds the supported duration or dimensions.");
  let path=input;
  if(convert){
   await run(ffmpeg,[...opening,"-map","0:v:0","-map","0:a:0?","-map_metadata","-1","-map_chapters","-1","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1","-c:v","libx264","-preset","fast","-crf","19","-pix_fmt","yuv420p","-threads","2","-c:a","aac","-b:a","160k","-ar","48000","-ac","2","-movflags","+faststart","-t","64","-y",out]);
   path=out;
  }
  const result=await run(ffmpeg,["-nostdin","-hide_banner","-xerror","-protocol_whitelist","file,pipe","-f",convert?"mov":format,"-threads","2","-i",path,"-map","0:v:0","-map","0:a:0?","-vf","blackdetect=d=0.3:pix_th=0.10","-af","silencedetect=n=-45dB:d=0.4","-f","null","-"]);
  const logs=result.stderr;
  const intervals=(kind)=>[...logs.matchAll(new RegExp(kind+"_start: ?([0-9.]+)","g"))].map(m=>Number(m[1]));
  const report={duration,decoded:true,blackStarts:intervals("black"),silenceStarts:intervals("silence"),audio:/Stream[^\n]*Audio:/.test(logs),bloodshot:null};
  if(bloodshot){
   try{const {stdout}=await run(bloodshot,["project","landmarks",path,"--rate","30"],45000);
   const data=JSON.parse(stdout);report.bloodshot={cuts:Array.isArray(data.cuts)?data.cuts.filter(c=>c.kind==="picture").map(c=>Number(c.seconds)).filter(Number.isFinite):[],silences:Array.isArray(data.silences)?data.silences.map(s=>({start:Number(s.start_seconds),end:Number(s.end_seconds)})):[]};}catch{ /* optional QA tool, report remains unavailable */ }
  }
  const file=convert?await readFile(out):null;
  if(file&&file.length>LIMIT)throw Error("MP4 exceeds the 50 MB export limit.");
  return {file,report};
 }finally{await rm(dir,{recursive:true,force:true});}
}

export async function nativeAudio(bytes,start,seconds,ffmpeg="ffmpeg"){
 if(!bytes.length||bytes.length>LIMIT||!Number.isFinite(start)||start<0||!Number.isFinite(seconds)||seconds<1||seconds>60||start+seconds>63.5)throw Error("Invalid clip range.");
 const dir=await mkdtemp(join(tmpdir(),"cred-audio-"));
 try{const input=join(dir,"source.mp4"),out=join(dir,"audio.mp3");await writeFile(input,bytes);
 await run(ffmpeg,["-nostdin","-hide_banner","-protocol_whitelist","file,pipe","-f","mov","-ss",String(start),"-i",input,"-t",String(seconds),"-map","0:a:0","-vn","-ac","1","-ar","16000","-b:a","64k","-y",out],45000);
 return await readFile(out);
 }finally{await rm(dir,{recursive:true,force:true});}
}
