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

test("three UGC plans each quote three credits for a 30 second ad", async () => {
  const plans = await planConcepts(pack, "", { type: "image/jpeg", bytes: new ArrayBuffer(0) },
    async rules => {
      assert.match(rules, /FOUR narrated shots/);
      return JSON.stringify({ concepts: ["Routine", "Product tour", "Look closer"].map(title => ({ ...draft, title, hook: title })) });
    }, can);
  assert.equal(plans.length, 3);
  for (const plan of plans) {
    assert.deepEqual(estimate(plan, 3), { credits: 3, missing: 0, seconds: 30 });
    assert.ok(plan.shots.every(s => s.line));
    assert.equal(plan.shots.filter(s => s.talk).length, 2);
    assert.equal(plan.shots.filter(s => s.view === "in-hand").length, 1);
    assert.deepEqual(readConcept(plan, pack, undefined, can), plan);
  }
  assert.equal(readConcept({ ...draft, shots: [shot, shot, shot, { ...shot, line: "" }] }, pack, undefined, can), null);
  assert.equal(readConcept({ ...draft, shots: [shot, shot, shot] }, pack, undefined, can), null);
});

test("measured speech fits 810 frames or fails without clipping", () => {
  const lengths = [4.2, 5.5, 7.6, 6.1];
  const slots = fitSpeech(lengths);
  assert.ok(slots.every((slot, i) => slot > lengths[i]));
  assert.equal(slots.reduce((frames, n) => frames + Math.round(n * 30), 0), 810);
  assert.throws(() => fitSpeech([8, 7, 8, 7]));
  assert.throws(() => fitSpeech([6, 0, 6, 6]));
});

import { verifiedHold, voiceMatches, voicePresent, shotViews } from "../lib/studio/ugc";

test("an uncertain label or unnatural grip must fall back to the source", () => {
  const good = { original: "ATTITUDE", generated: "ATTITUDE", samePerson: true, sameProduct: true,
    naturalGrip: true, unobstructed: true, allTextMatches: true, noAddedText: true, maxHands: 2 };
  assert.ok(verifiedHold(JSON.stringify(good)));
  for (const change of [{ generated: "ATTlTUDE" }, { original: "", generated: "" },
    { allTextMatches: false }, { naturalGrip: false }, { samePerson: undefined }, { noAddedText: false }, { maxHands: 3 }, { maxHands: undefined }])
    assert.equal(verifiedHold(JSON.stringify({ ...good, ...change })), false);
  assert.equal(verifiedHold("invalid JSON"), false);
});

test("timestamps must match the script when available", () => {
  const words = [{ text: "Body", start: 0, end: 0.4 }, { text: "cream", start: 0.5, end: 1 }];
  assert.ok(voiceMatches("Body cream!", words));
  assert.equal(voiceMatches("Body lotion", words), false);
  assert.equal(voiceMatches("Body cream", [...words].reverse()), false);
});

test("silent and interrupted narration cannot export", () => {
  const audio = new Float32Array(5000);
  assert.equal(voicePresent(audio, 1000), false);
  audio.fill(0.1);
  assert.ok(voicePresent(audio, 1000));
  audio.fill(0, 1000, 3000);
  assert.equal(voicePresent(audio, 1000), false);
});

test("an arbitrary storyboard cannot omit both speaker clips or insert a new route", () => {
  assert.deepEqual(shotViews("product"), ["speaker", "product", "in-hand", "speaker"]);
  assert.deepEqual(shotViews("external"), ["speaker", "in-hand", "product", "speaker"]);
});

import { passesMotionReview, dailyLimit } from "../lib/studio/ugc";

test("a label that drifts mid-demo rejects the entire generated insert", () => {
  const review = { naturalMovement: true, samePerson: true, noAddedText: true,
    realInteraction: true, sameProduct: true, allTextMatches: true,
    maxHands: 2, reference: "ATTITUDE", labels: ["ATTITUDE", "ATTITUDE", "ATTITUDE"] };
  assert.ok(passesMotionReview(JSON.stringify(review), true));
  for (const change of [{ labels: ["ATTITUDE", "ATT1TUDE", "ATTITUDE"] },
    { labels: [] }, { naturalMovement: false }, { samePerson: false }, { realInteraction: false }])
    assert.equal(passesMotionReview(JSON.stringify({ ...review, ...change }), true), false);
  assert.equal(passesMotionReview("unavailable", true), false);
});

test("speaking clips require explicit audio and lip-sync approval", () => {
  const review = { naturalMovement: true, samePerson: true, noAddedText: true, maxHands: 1, lipSync: true, continuousSpeech: true };
  assert.ok(passesMotionReview(JSON.stringify(review), false));
  assert.equal(passesMotionReview(JSON.stringify({ ...review, lipSync: false }), false), false);
  assert.equal(passesMotionReview(JSON.stringify({ ...review, continuousSpeech: false }), false), false);
});

test("daily limit treats missing configuration as disabled and invalid settings as zero", () => {
  assert.equal(dailyLimit(), null);
  assert.equal(dailyLimit("9"), 9);
  for (const value of ["-1", "1.2", "no", "0"]) assert.equal(dailyLimit(value), 0);
});

test("motion and creator reuse require a structured UGC storyboard", () => {
  const reuse = "a".repeat(24);
  const shots = draft.shots.map((s, i) => ({ ...s, view: shotViews("in-hand")[i] }));
  const c = readConcept({ ...draft, shots, reuse, animate: true }, pack, undefined, can);
  assert.equal(c?.animate, true);
  assert.equal(c?.reuse, reuse);
  assert.equal(readConcept({ ...draft, shots, reuse: "../../x" }, pack, undefined, can)?.reuse, undefined);
  assert.equal(readConcept({ ...draft, animate: true }, pack, undefined, can)?.animate, undefined);
});

import { demoAction, demoApproved } from "../lib/studio/ugc";
import { testPlans, shotBrief } from "../lib/studio/free-test";
import { asEndCard, newDoc } from "../lib/studio/doc";

test("hands-on mode quotes all four clips and never accepts an unstructured plan", () => {
  const shots = draft.shots.map((s, i) => ({ ...s, view: shotViews("in-hand")[i] }));
  const demo = readConcept({ ...draft, shots, demo: true }, pack, undefined, can)!;
  assert.deepEqual(estimate(demo, 3), { credits: 4, seconds: 30, missing: 1 });
  assert.equal(readConcept({ ...draft, demo: true }, pack, undefined, can)?.demo, undefined);
  assert.match(demoAction(pack.subject, "Rub it into dry elbows"), /dry elbows/);
  assert.match(demoAction("Coffee maker", "Fill filter"), /Fill filter/);
});
test("a speaking presenter needs grip, legible packaging and lip sync, use requires visible action", () => {
  const ok = { samePerson:true, naturalMovement:true, realInteraction:true, naturalGrip:true, sameProduct:true,
    allTextMatches:true, noAddedText:true, maxHands:2, reference:"ABC", labels:["ABC","ABC","ABC"], continuousSpeech:true, lipSync:true };
  assert.ok(demoApproved(JSON.stringify(ok), "speaker"));
  assert.equal(demoApproved(JSON.stringify({ ...ok, labels:["ABC","ABD","ABC"] }), "speaker"), false);
  assert.equal(demoApproved(JSON.stringify({ ...ok, naturalGrip:false }), "speaker"), false);
  assert.equal(demoApproved(JSON.stringify({ ...ok, lipSync:false }), "speaker"), false);
  assert.equal(demoApproved(JSON.stringify(ok), "application"), false);
  assert.ok(demoApproved(JSON.stringify({ ...ok, useCompleted:true, naturalHands:true }), "application"));
});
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
  const seen = { samePerson:true, naturalMovement:true, realInteraction:true, naturalGrip:true, naturalHands:true,
    useCompleted:true, sameProduct:true, allTextMatches:true, noAddedText:true, labelPresent:true,
    reference:"ATTITUDE", labels:["ATTITUDE","ATTITUDE","ATTITUDE"], continuousSpeech:true, lipSync:true };
  for (const view of ["speaker", "in-hand", "application"] as const) {
    assert.ok(demoApproved(JSON.stringify({ ...seen, maxHands:2 }), view));
    for (const maxHands of [3, 2.5, -1, "2", null, undefined])
      assert.equal(demoApproved(JSON.stringify({ ...seen, maxHands }), view), false);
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
  const clip = { ...hold, naturalMovement:true, realInteraction:true, reference:"", labels:["","",""] };
  assert.ok(demoApproved(JSON.stringify(clip), "in-hand"));
  assert.equal(demoApproved(JSON.stringify({ ...clip, labels:["","CUP",""] }), "in-hand"), false);
  assert.equal(demoApproved(JSON.stringify({ ...clip, labels:[] }), "in-hand"), false);
});
