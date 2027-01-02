import test from "node:test";
import assert from "node:assert/strict";
import {uploadIssue,uploadSize,uploadedDoc,MAX_FILE_BYTES} from "../lib/studio/video-upload";
import {trimShot,moveShot,shotCaption,timelineSeconds} from "../lib/studio/video-edit";
const file={name:"test.mp4",type:"video/mp4",size:1024};
test("accept only bounded video uploads",()=>{
  assert.equal(uploadIssue([file]),"");
  assert.ok(uploadIssue([{...file,name:"test.jpg"}]));
  assert.ok(uploadIssue([{...file,size:MAX_FILE_BYTES+1}]));
  assert.ok(uploadIssue(Array(6).fill(file)));
  assert.ok(uploadIssue(Array(3).fill({...file,size:MAX_FILE_BYTES})));
});
test("upload ratios map to standard placements",()=>{
  assert.equal(uploadSize(1080,1920),"9:16");
  assert.equal(uploadSize(1080,1350),"4:5");
  assert.equal(uploadSize(1080,1080),"1:1");
  assert.equal(uploadSize(1920,1080),"1.91:1");
});
test("uploaded clips can be trimmed, reordered and captioned with original untouched",()=>{
  const original=uploadedDoc([{blob:"one",seconds:5},{blob:"two",seconds:4}],"poster");
  assert.equal(original.ending,false);
  assert.equal(original.uploadedVideo,true);
  const edited=shotCaption(trimShot(moveShot(original,1,-1),0,2,4),0,"New caption");
  assert.equal(timelineSeconds(edited),7);
  assert.equal(edited.shots?.[0].blob,"two");
  assert.equal(edited.shots?.[0].words,"New caption");
  assert.equal(original.shots[0].seconds,5);
  assert.throws(()=>uploadedDoc([{blob:"oversize",seconds:61}],"poster"));
});
