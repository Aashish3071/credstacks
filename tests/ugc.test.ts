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

test("three UGC plans each quote four credits for a 30 second ad", async () => {
  const plans = await planConcepts(pack, "", { type: "image/jpeg", bytes: new ArrayBuffer(0) },
    async rules => {
      assert.match(rules, /FOUR talking shots/);
      return JSON.stringify({ concepts: ["Routine", "Product tour", "Look closer"].map(title => ({ ...draft, title, hook: title })) });
    }, can);
  assert.equal(plans.length, 3);
  for (const plan of plans) {
    assert.deepEqual(estimate(plan, 3), { credits: 4, missing: 1, seconds: 30 });
    assert.ok(plan.shots.every(s => s.line && s.presenter && s.talk));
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
