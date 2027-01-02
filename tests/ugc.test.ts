import assert from "node:assert/strict";
import test from "node:test";
import { metadata, publicAddress, siteUrl } from "../lib/studio/website";
import { fitSpeech } from "../lib/studio/ugc";
import { planConcepts, readConcept } from "../lib/studio/story";
import { estimate } from "../lib/studio/project";

const pack = { subject: "ATTITUDE Body Cream", goal: "intro", lang: "en", adType: "ugc", photo: "original", detail: "", clip: false } as const;
const can = { voice: true, presenter: true };
const shot = { setting: "Warm neutral background", action: "Speak directly to camera", line: "Take a closer look at ATTITUDE Body Cream.", words: "Body cream" };
const draft = { presenter: "An invented adult in a plain shirt", plot: "A presenter introduces the product.", shots: Array(4).fill(shot) };

test("a listing can supply a product-specific image alongside a generic social image", () => {
  const html = '<meta property="og:image" content="/logo.png"><script type="application/ld+json">{"@graph":[{"@type":"Product","name":"ATTITUDE Body Cream","image":[{"url":"/cream.jpg"}]}]}</script>';
  assert.equal(metadata(html, true).image, "/cream.jpg");
  assert.equal(metadata(html, true).name, pack.subject);
  assert.equal(metadata(html).image, undefined);
  assert.equal(metadata('<meta name="twitter:image" content="/x?a=1&amp;b=2">', true).image, "/x?a=1&b=2");
  assert.throws(() => siteUrl("https://127.0.0.1/photo", true));
  assert.equal(publicAddress("169.254.169.254"), false);
  assert.equal(siteUrl("https://cdn.example.org/file?size=large", true).search, "?size=large");
});

test("three UGC plans each quote 15 credits for a 30 second ad", async () => {
  const plans = await planConcepts(pack, "", { type: "image/jpeg", bytes: new ArrayBuffer(0) },
    async rules => {
      assert.match(rules, /3 to 5 shots/);
      return JSON.stringify({ concepts: ["Routine", "Product tour", "Look closer"].map((title,i) => ({
        ...draft, title, hook:title, shots:draft.shots.map((s,j)=>({...s,
          view:["speaker","in-hand","application","speaker"][j],
          camera:["Side view on a tripod","Slow overhead pan","Close handheld push"][i],
          line:j?s.line:["Watch the morning routine.","What is inside this tube?","Take a closer look."][i]
        }))
      })) });
    }, can);
  assert.equal(plans.length, 3);
  for (const plan of plans) {
    assert.deepEqual(estimate(plan, 10), { credits: 15, missing: 5, seconds: 30 });
    assert.ok(plan.shots.every(s => s.line));
    assert.deepEqual(plan.shots.map(s => s.view), ["speaker", "in-hand", "application", "speaker"]);
    assert.deepEqual(plan.shots.map(s => s.talk), [true, true, false, true]);
    assert.deepEqual(readConcept(plan, pack, undefined, can), plan);
  }
  assert.equal(readConcept({ ...draft, shots: [shot, shot, shot, { ...shot, line: "" }] }, pack, undefined, can), null);
  assert.equal(readConcept({ ...draft, shots: [shot, shot] }, pack, undefined, can), null);
});

test("measured speech fits 810 frames or fails without clipping", () => {
  const lengths = [4.2, 5.5, 7.6, 6.1];
  const slots = fitSpeech(lengths);
  assert.ok(slots.every((slot, i) => slot > lengths[i]));
  assert.equal(slots.reduce((frames, n) => frames + Math.round(n * 30), 0), 810);
  assert.throws(() => fitSpeech([8, 7, 8, 7]));
  assert.throws(() => fitSpeech([6, 0, 6, 6]));
});

import { verifiedHold, voicePresent } from "../lib/studio/ugc";

test("an uncertain label or unnatural grip must fall back to the source", () => {
  const good = { original: "ATTITUDE", generated: "ATTITUDE", samePerson: true, sameProduct: true,
    naturalGrip: true, unobstructed: true, allTextMatches: true, noAddedText: true, maxHands: 2 };
  assert.ok(verifiedHold(JSON.stringify(good)));
  for (const change of [{ generated: "ATTlTUDE" }, { original: "", generated: "" },
    { allTextMatches: false }, { naturalGrip: false }, { samePerson: undefined }, { noAddedText: false }, { maxHands: 3 }, { maxHands: undefined }])
    assert.equal(verifiedHold(JSON.stringify({ ...good, ...change })), false);
  assert.equal(verifiedHold("invalid JSON"), false);
});

test("silent and interrupted narration cannot export", () => {
  const audio = new Float32Array(5000);
  assert.equal(voicePresent(audio, 1000), false);
  audio.fill(0.1);
  assert.ok(voicePresent(audio, 1000));
  audio.fill(0, 1000, 3000);
  assert.equal(voicePresent(audio, 1000), false);
});

import { clipApproved, clipReview, dailyLimit, phoneLook, sheetPrompt, castPrompt, talkPrompt } from "../lib/studio/ugc";

test("a storyboard from the browser cannot change which shots are filmed", () => {
  const shots = draft.shots.map(s => ({ ...s, view: "product", talk: false, seconds: 60 }));
  const plan = readConcept({ ...draft, shots }, pack, undefined, can)!;
  assert.deepEqual(plan.shots.map(s => s.view), ["speaker", "in-hand", "application", "speaker"]);
  assert.equal(estimate(plan, 0).credits, 15);
});

const ok = { samePerson:true, naturalMovement:true, realInteraction:true, naturalGrip:true, sameProduct:true, looksReal:true,
  allTextMatches:true, noAddedText:true, maxHands:2, labelPresent:true };
const talking = { ...ok, naturalHands:true, reference:"ABC", labels:["ABC","ABC","ABC"], lipSync:true, continuousSpeech:true, saysLine:true };
const using = { ...ok, naturalHands:true, useCompleted:true, reference:"ABC", labels:["ABC","ABC","ABC"] };

test("a talking clip needs lips, words, face, product and grip to be right", () => {
  for (const view of ["speaker", "in-hand"] as const) {
    assert.ok(clipApproved(JSON.stringify(talking), view));
    for (const key of Object.keys(talking).filter(k => k !== "labelPresent"))
      for (const bad of [false, undefined, "yes"]) assert.equal(clipApproved(JSON.stringify({ ...talking, [key]: bad }), view), false, key);
    assert.equal(clipApproved("unavailable", view), false);
  }
});
test("the close-up needs a finished action and the same print from start to end", () => {
  assert.ok(clipApproved(JSON.stringify(using), "application"));
  for (const change of [{ labels:["ABC","ABD","ABC"] }, { labels:[] }, { useCompleted:false }, { naturalHands:false }, { looksReal:false }])
    assert.equal(clipApproved(JSON.stringify({ ...using, ...change }), "application"), false);
});
test("every key the approval needs is asked for in the review", () => {
  for (const [view, answer] of [["speaker", talking], ["application", using]] as const)
    for (const key of Object.keys(answer)) assert.ok(clipReview(view, "Look at this lid.", "Open the lid").includes(key), key);
});

test("the playbook reaches the prompts: phone look, no glossy skin, one sheet, exact words", () => {
  const plan = { action: "They fold a towel while talking.", setting: "A small kitchen in Pune", camera: "Phone propped low on a shelf", light: "One ceiling bulb" };
  const prompt = talkPrompt(plan, 0, "See how this lid closes.");
  for (const part of [...Object.values(plan), "See how this lid closes.", phoneLook, "no music", "audio reference", "do not introduce a third hand"]) assert.ok(prompt.includes(part), part);
  assert.equal(prompt, talkPrompt(plan, 3, "See how this lid closes."), "Custom camera direction overrides shot index");
  assert.notEqual(prompt,talkPrompt({...plan,camera:"Overhead macro"},3,"See how this lid closes."));
  assert.match(sheetPrompt, /two rows of three/);
  // Asking for pores or shine is what makes AI people look like wax.
  for (const text of [phoneLook, sheetPrompt, castPrompt("A person.", "A room"), prompt]) assert.doesNotMatch(text, /pores|shiny|glossy|oily/i);
});

test("daily limit treats missing configuration as disabled and invalid settings as zero", () => {
  assert.equal(dailyLimit(), null);
  assert.equal(dailyLimit("9"), 9);
  for (const value of ["-1", "1.2", "no", "0"]) assert.equal(dailyLimit(value), 0);
});

test("a saved presenter can only be named by its ad", () => {
  const reuse = "a".repeat(24);
  assert.equal(readConcept({ ...draft, reuse }, pack, undefined, can)?.reuse, reuse);
  assert.equal(readConcept({ ...draft, reuse: "../../x" }, pack, undefined, can)?.reuse, undefined);
});

import { testPlans, shotBrief } from "../lib/studio/free-test";
import { asEndCard, newDoc } from "../lib/studio/doc";

test("hands-on free editor accepts a silent insert, keeps spoken bookends", () => {
  const plan = testPlans(pack.subject, "", "Shop", "ugc")[2];
  assert.deepEqual(plan.shots.map(s => [s.seconds, s.spoken]), [[15,true],[6,false],[15,true]]);
  assert.match(shotBrief(plan, pack.subject, "", 2), /voiceover/);
});
test("end card does not repeat the product headline", () => {
  const doc = newDoc({ layout:"minimal", font:"sans", main:"#111111", on:"#ffffff", logo:null, media:null,
    name:"Example", headline:"Example", detail:"", cta:"Shop" });
  assert.equal(asEndCard(doc).texts.filter(t => t.text === "Example").length, 1);
});

// 26 December 2026: two hands rubbed in the cream while a third held the tube, and nothing caught it.
test("the ATTITUDE three-hand shot is rejected in every view", () => {
  for (const [view, answer] of [["speaker", talking], ["in-hand", talking], ["application", using]] as const) {
    assert.ok(clipApproved(JSON.stringify({ ...answer, maxHands:2 }), view));
    for (const maxHands of [3, 2.5, -1, "2", null, undefined])
      assert.equal(clipApproved(JSON.stringify({ ...answer, maxHands }), view), false);
  }
});
test("a plain product passes only when the checker says it has no print", () => {
  const hold = { samePerson:true, naturalGrip:true, sameProduct:true, unobstructed:true, noAddedText:true,
    allTextMatches:true, maxHands:1, labelPresent:false, original:"", generated:"" };
  assert.ok(verifiedHold(JSON.stringify(hold)));
  // Unreadable print, print the AI added, and a contradictory answer all fail.
  for (const change of [{ labelPresent:true }, { labelPresent:undefined }, { generated:"CUP" }, { noAddedText:false },
    { allTextMatches:false }, { original:"CUP", generated:"CUP" }, { sameProduct:false }])
    assert.equal(verifiedHold(JSON.stringify({ ...hold, ...change })), false);
  const clip = { ...using, labelPresent:false, reference:"", labels:["","",""] };
  assert.ok(clipApproved(JSON.stringify(clip), "application"));
  assert.equal(clipApproved(JSON.stringify({ ...clip, labels:["","CUP",""] }), "application"), false);
  assert.equal(clipApproved(JSON.stringify({ ...clip, labels:[] }), "application"), false);
});
