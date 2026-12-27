import assert from "node:assert/strict";
import test from "node:test";
import { angleHeadlines, creativeBrief, similar, camera } from "../lib/studio/creative";
import { captionAt } from "../lib/studio/doc";
import { timedShots } from "../lib/studio/free-test";
import { findFault } from "../lib/studio/planner";

test("a scent is not an ingredient and the routine follows the category", () => {
  const name = "ATTITUDE Super Leaves Body Cream";
  assert.equal(creativeBrief(name, "Pear & Amber")[2].title, "Detail");
  assert.match(creativeBrief(name, "Ingredients: Oat")[2].scene, /Oat/);
  assert.match(creativeBrief(name)[1].scene, /bathroom/);
  assert.equal(new Set(angleHeadlines(name, "Pear & Amber")).size, 3);
  assert.ok(similar("Try this body cream!", "TRY this body cream"));
  assert.equal(new Set([0,1,2,3].map(i => camera(i,4))).size, 4);
});

test("pack review requires matching legible print when a label is present", async () => {
  const p = { type:"image/jpeg", bytes:new ArrayBuffer(0) };
  const check = (candidate:string, label_present?:boolean) => findFault(p,p,async () =>
    JSON.stringify({same_subject:true,stray_text:false,extra_hands:false,reference:"ATTITUDE",candidate,label_present}));
  assert.equal(await check("ATTITUDE", true),"passed");
  assert.equal(await check("ATTITUD3", true),"text");
  assert.equal(await check("", true),"text");
  assert.equal(await check("ATTITUDE"),"unchecked");
});

test("a picture with an extra hand, or no answer about hands, never passes", async () => {
  const p = { type:"image/jpeg", bytes:new ArrayBuffer(0) };
  const check = (extra_hands?:boolean) => findFault(p,p,async () =>
    JSON.stringify({same_subject:true,stray_text:false,extra_hands,label_present:false,reference:"",candidate:""}));
  assert.equal(await check(false),"passed");
  assert.equal(await check(true),"hands");
  assert.equal(await check(),"unchecked");
});

const shots = [15,6,9].map(seconds => ({seconds, words:"Default"}));
test("subtitles span the demonstration cut and disappear in gaps", () => {
  const result = timedShots(shots,"1\r\n00:00:14,500 --> 00:00:16,000\r\nBody cream");
  assert.equal(captionAt(result[0],14),"");
  assert.equal(captionAt(result[0],14.5),"Body cream");
  assert.equal(captionAt(result[1],0),"Body cream");
  assert.equal(captionAt(result[1],1),"");
  assert.equal(captionAt(result[2],2),"");
  assert.equal(timedShots(shots,""),shots);
});
test("reject overlapping, invalid or overlong cues", () => {
  for (const end of ["30,001","01,000","bad"])
    assert.throws(() => timedShots(shots,"00:00:02,000 --> 00:00:"+end+"\nBody"));
  assert.throws(() => timedShots(shots,"00:00:00,000 --> 00:00:02,000\nA\n\n00:00:01,000 --> 00:00:03,000\nB"));
});
