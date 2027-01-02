import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {nativeVideo,nativeAudio} from "../lib/studio/native-video.mjs";
test("WebM becomes decoded H264/AAC MP4, bounded QA and caption audio",{timeout:120000},async()=>{
 const ffmpeg=process.env.FFMPEG_BIN||join(process.cwd(),"node_modules","ffmpeg-static",process.platform==="win32"?"ffmpeg.exe":"ffmpeg");
 const dir=await mkdtemp(join(tmpdir(),"native-video-test-"));
 try{
 const src=join(dir,"source.webm");execFileSync(ffmpeg,["-v","error","-f","lavfi","-i","color=red:size=160x240:rate=25","-f","lavfi","-i","sine=frequency=440:sample_rate=48000","-t","2","-c:v","libvpx-vp9","-c:a","libopus","-y",src]);
 const result=await nativeVideo(await readFile(src),{ffmpeg});
 assert.ok(result.file);assert.equal(result.report.audio,true);assert.equal(result.report.decoded,true);
 assert.equal(result.report.silenceStarts.length,0);
 const out=join(dir,"out.mp4");await writeFile(out,result.file);
 let info="";try{execFileSync(ffmpeg,["-hide_banner","-i",out],{stdio:["ignore","pipe","pipe"]});}catch(e){info=e.stderr.toString();}
 assert.match(info,/Video: h264/);assert.match(info,/Audio: aac/);
 const audio=await nativeAudio(result.file,0,1,ffmpeg);assert.ok(audio.length>100);
 await assert.rejects(nativeVideo(new Uint8Array([1,2,3]),{ffmpeg}));
 }finally{await rm(dir,{recursive:true,force:true});}
});
