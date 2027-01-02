import {test} from "node:test";
import assert from "node:assert/strict";
import {moveShot,shotCaption,trimShot,minShotSeconds,timelineSeconds} from "../lib/studio/video-edit";
import type {Doc} from "../lib/studio/doc";
const original:Doc={layout:"end",font:"sans",main:"#fff",on:"#111",logo:null,texts:[],nudge:{},crop:{},media:{kind:"video",blob:"a",poster:"product"},shots:[{blob:"a",seconds:7,words:"First",voice:"voice-a",heard:5,line:"First",cues:[{at:0,text:"First"}]},{blob:"b",seconds:8,words:"Second",voice:"voice-b",heard:6},{blob:"c",seconds:12,words:"Third"}]};
test("moving shots preserves voice, source photo, captions and timing",()=>{
  const edited=moveShot(original,0,1);
  assert.equal(edited.shots?.[0].blob,"b");
  assert.equal(edited.shots?.[0].voice,"voice-b");
  assert.equal(edited.shots?.[1].cues?.[0].text,"First");
  assert.equal(edited.media?.blob,"b");assert.equal(edited.media?.poster,"product");
  assert.equal(original.shots?.[0].blob,"a");assert.equal(timelineSeconds(edited),30);
  assert.equal(moveShot(original,0,-1),original);
});
test("tail trim protects measured speech and flags a shorter edited timeline",()=>{
  assert.equal(trimShot(original,0,4,7),original);
  assert.equal(trimShot(original,0,8,7),original);
  const trimmed=trimShot(original,0,6,7);
  assert.equal(trimmed.shots?.[0].seconds,6);assert.equal(timelineSeconds(trimmed),29);
  assert.equal(trimmed.editedTimeline,true);assert.equal(original.shots?.[0].seconds,7);
  assert.equal(minShotSeconds({seconds:5,words:"",voice:"unknown"}),5);
});
test("caption edit keeps the original dialogue and source references",()=>{
  const changed=shotCaption(original,0,"New caption");
  assert.equal(changed.shots?.[0].words,"New caption");
  assert.equal(changed.shots?.[0].line,"First");assert.equal(changed.shots?.[0].voice,"voice-a");
});
