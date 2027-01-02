import test from "node:test";
import assert from "node:assert/strict";
import {creatorActionIssue,productMotionIssue,productMotionReview,shotDurationIssue} from "../lib/studio/motion-quality";
import {talkPrompt,twoHands} from "../lib/studio/ugc";
const good={sameProduct:true,printAccurate:true,realMotion:true,actionMatches:true,cameraMatches:true,naturalHands:true,noAddedText:true};
test("motion review protects packaging and rejects frozen substitute for approved action",()=>{
  assert.equal(productMotionIssue(JSON.stringify(good)),null);
  assert.match(productMotionIssue(JSON.stringify({...good,realMotion:false}))!,/movement/);
  assert.match(productMotionIssue(JSON.stringify({...good,printAccurate:false}))!,/packaging/);
  assert.match(productMotionIssue(JSON.stringify({...good,cameraMatches:false}))!,/camera/);
  assert.match(productMotionIssue("{}")!,/Product/);
  assert.match(productMotionIssue("not json")!,/unavailable/);
});
test("approved camera-only or intentionally static shots remain valid",()=>{
  const shot={action:"Locked camera, candle flame moves",setting:"Desk at night",camera:"Fixed macro"};
  const prompt=productMotionReview(shot);
  assert.ok(prompt.includes(shot.action));
  assert.ok(prompt.includes(shot.camera));
  assert.match(prompt,/respect intentionally static or camera-only/);
});
test("a video track must play and cover the approved slot",()=>{
  assert.equal(shotDurationIssue(6.5,7,true),null);
  assert.match(shotDurationIssue(6.5,5,true)!,/shorter/);
  assert.match(shotDurationIssue(6.5,7,false)!,/playable/);
  assert.match(shotDurationIssue(6.5,NaN,true)!,/playable/);
});
test("the creator should perform the approved action and framing",()=>{
  assert.equal(creatorActionIssue('{"actionMatches":true,"cameraMatches":true}'),null);
  assert.match(creatorActionIssue('{"actionMatches":false,"cameraMatches":true}')!,/action/);
  const shot={action:"Hold tube then unscrew cap with the other hand",setting:"Bright kitchen",camera:"Medium shot then over-shoulder",light:"Window"};
  const prompt=talkPrompt(shot,0,"Here is the cream.");
  assert.ok(prompt.includes(shot.action));assert.ok(prompt.includes(shot.camera));
  assert.ok(prompt.includes("Bright kitchen"));assert.ok(prompt.includes("Here is the cream."));
  assert.match(prompt,/not a face-only zoom/);
  assert.match(twoHands,/two hands interact/);
});
