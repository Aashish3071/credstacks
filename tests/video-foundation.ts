import test from "node:test";
import assert from "node:assert/strict";
import {composition,projectZip,wav} from "../lib/studio/hyperframes";
import {applyAvatar,avatarDirection} from "../lib/studio/avatar";
import {talkingFramePrompt} from "../lib/studio/ugc";

test("casting removes stale references without changing the storyboard",()=>{
  const base={title:"Demo",hook:"Hook",plot:"Product",shots:[],presenter:"old",creator:"Maya" as const,reuse:"old",frames:["a"],preview:"b",holding:"c",voice:"female" as const};
  const choice={kind:"custom" as const,name:"New",description:"Fictional adult with brown curly hair",voice:"male" as const};
  const next=applyAvatar(base,choice);
  assert.equal(next.presenter,choice.description);assert.equal(next.voice,"male");
  assert.equal(next.creator,undefined);assert.equal(next.reuse,undefined);assert.equal(next.frames,undefined);assert.equal(next.shots,base.shots);
  assert.match(avatarDirection(choice),/current brief/);
  const saved=applyAvatar(base,{kind:"saved",name:"Saved",itemId:"a".repeat(24),description:"Same fictional adult"});
  assert.equal(saved.reuse,"a".repeat(24));assert.equal(saved.creator,undefined);
});
test("talking keyframe follows each shot's own directions",()=>{
  const prompt=talkingFramePrompt({action:"Hold bottle and rotate cap",setting:"Kitchen",camera:"Over shoulder",light:"Window left"});
  for(const part of ["Hold bottle and rotate cap","Kitchen","Over shoulder","Window left","opening keyframe"])assert.ok(prompt.includes(part));
});
test("HyperFrames timeline includes exact duration, timed captions and local assets",()=>{
  const html=composition([{file:"assets/one.mp4",seconds:7,words:"x",cues:[{at:1,text:"<script>"}],heard:5},{file:"assets/two.mp4",seconds:20},{file:"assets/card.png",seconds:3,still:true}],1080,1920,"assets/soundtrack.wav");
  assert.match(html,/data-duration="30"/);assert.match(html,/data-start="27" data-duration="3"/);assert.match(html,/data-width="1080" data-height="1920"/);
  assert.match(html,/&lt;script&gt;/);assert.ok(!html.includes("<script>"));assert.match(html,/data-start="1" data-duration="4.1"/);
  assert.throws(()=>composition([{file:"../escape",seconds:1}],1080,1920));
});
test("project ZIP has correct CRC, central directory and prevents path traversal",async()=>{
  const zip=await projectZip([{name:"index.html",data:new Blob(["123456789"])}]);
  const v=new DataView(await zip.arrayBuffer());
  assert.equal(v.getUint32(0,true),0x04034b50);assert.equal(v.getUint32(14,true),0xcbf43926);assert.equal(v.getUint32(v.byteLength-22,true),0x06054b50);
  await assert.rejects(projectZip([{name:"../bad",data:new Blob()}]));
});
test("PCM WAV header and samples preserve duration and levels",async()=>{
  const audio=wav({numberOfChannels:1,sampleRate:2,length:2,getChannelData:()=>new Float32Array([-1,1])});
  const v=new DataView(await audio.arrayBuffer());
  assert.equal(v.getUint32(40,true),4);assert.equal(v.getInt16(44,true),-32768);assert.equal(v.getInt16(46,true),32767);
});
