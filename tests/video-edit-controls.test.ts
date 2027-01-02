import {describe,it} from "node:test";
import assert from "node:assert/strict";
import {splitShot,editCommand,audioLevel,clipLevel,timelineSeconds} from "../lib/studio/video-edit";
import {uploadedDoc} from "../lib/studio/video-upload";
import {composition} from "../lib/studio/hyperframes";
describe("non destructive upload timeline",()=>{
 it("splits and preserves source offsets and duration",()=>{
  const doc=uploadedDoc([{blob:"clip",seconds:18}],"poster");
  const split=splitShot(doc,0,5);
  assert.deepEqual(split.shots!.map(s=>[s.sourceStart??0,s.seconds]),[[0,5],[5,13]]);
  assert.equal(timelineSeconds(split),18);
  assert.equal(doc.shots!.length,1);
  assert.equal(splitShot(split,1,3).shots![2].sourceStart,8);
  assert.ok(composition([{file:"assets/clip.mp4",seconds:13,sourceStart:5}],1080,1920).includes('data-media-start="5"'));
 });
 it("moves sound levels and supports local instructions",()=>{
  const doc=uploadedDoc([{blob:"clip",seconds:18}],"poster");
  assert.equal(audioLevel(doc,"source",.5).audioMix?.source,.5);
  assert.equal(clipLevel(doc,0,.2).shots![0].sourceGain,.2);
  assert.equal(editCommand(doc,0,"Split at 5 seconds").doc.shots!.length,2);
  assert.equal(editCommand(doc,0,"Source volume to 40%").doc.audioMix?.source,.4);
  assert.equal(editCommand(doc,0,"Caption: Hello").doc.shots![0].words,"Hello");
  assert.equal(editCommand(doc,0,"unknown").doc,doc);
 });
});

import {applyCues,wordCues} from "../lib/studio/video-edit";
import {captionAt} from "../lib/studio/doc";

it("validates caption timing and leaves narration unchanged",()=>{
 const doc=uploadedDoc([{blob:"clip",seconds:18}],"poster");
 const cues=wordCues([{text:"Hello",start:0,end:.5},{text:"world",start:.6,end:1}],18);
 const updated=applyCues(doc,0,cues);
 assert.equal(captionAt(updated.shots![0],.7),"Hello world");
 assert.equal(captionAt(updated.shots![0],2),"");
 assert.equal(applyCues(doc,0,[{at:17,until:19,text:"invalid"}]),doc);
 assert.equal(splitShot(updated,0,5),updated);
});
