import assert from "node:assert/strict";
import test from "node:test";
import { speechIssue } from "../lib/studio/quality";
import { sameLabel } from "../lib/studio/wording";
import { findAdFault, findFault, honest } from "../lib/studio/planner";
import { clipIssue, verifiedHold } from "../lib/studio/ugc";
import type { Pack } from "../lib/studio/recipes";

const heard = (text: string) => text.split(" ").map((w, i) => ({ text: w, start: i, end: i + 0.8 }));
const said = (line: string, transcript: string) => speechIssue(line, heard(transcript), heard(transcript).length);

test("speech passes when the transcript only writes the same words differently", () => {
  for (const [line, transcript] of [
    ["Lasts twelve hours", "Lasts 12 hours."],
    ["Lasts 25 hours", "lasts twenty-five hours"],
    ["A hundred and fifty washes", "150 washes"],
    ["Only ₹1,299 today", "Only 1299 rupees today"],
    ["Only Rs. 499 today", "only four hundred and ninety nine rupees today"],
    ["With 2.5% retinol", "with two point five percent retinol"],
    ["Okay, my favourite colour", "OK my favorite color"],
    ["A moisturiser in 50ml", "a moisturizer in 50 milliliters"],
    ["I keep Biotique in my bag", "I keep Biotic in my bag"],
    ["I love Credstacks now", "I love Cred Stacks now"],
    ["Yeh cream bahut acchi hai", "यह क्रीम बहुत अच्छी है"],
    ["यह क्रीम बहुत अच्छी है", "Yeh cream bahut acchi hai"],
    ["बारह घंटे चलता है", "12 घंटे चलता है"],
    ["Barah ghante chalta hai", "बारह घंटे चलता है"],
    ["पाँच मिनट", "५ मिनट"],
  ]) assert.equal(said(line, transcript), null, `${line} / ${transcript}`);
});

test("speech still fails on missing, extra or changed words and numbers", () => {
  for (const [line, transcript] of [
    ["Lasts twelve hours", "Lasts 20 hours"],
    ["Lasts twelve hours", "Lasts twelve"],
    ["Made without sulphates", "Made with sulphates"],
    ["A healthy glow every day", "an unhealthy glow every day"],
    ["With 2.5% retinol", "with 25% retinol"],
    ["Only ₹499 today", "only 499 dollars today"],
    ["Wash your face", "wash your fake"],
    ["It is a soft cream", "it is not a soft cream"],
    ["I keep Biotique in my bag", "I keep Himalaya in my bag"],
    ["यह क्रीम अच्छी है", "yeh cream acchi nahi hai"],
    ["Yeh cream acchi hai", "यह साबुन अच्छी है"],
  ]) assert.ok(said(line, transcript), `${line} / ${transcript}`);
});

const photo = { type: "image/jpeg", bytes: new ArrayBuffer(1) };
test("labels ignore capitals, spaces and punctuation but not letters or numbers", async () => {
  for (const [a, b] of [["ATTITUDE\nPear & Amber, 50 ml", "Attitude pear amber 50ML"], ["Glow™ Serum", "GLOW SERUM"]]) assert.ok(sameLabel(a, b), a);
  for (const [a, b] of [["ATTITUDE", "ATTITUD3"], ["50 ml", "60 ml"], ["2.5% Retinol", "25% Retinol"], ["SPF 50+", "SPF 50"], ["Glow Serum", "Glow"]]) assert.equal(sameLabel(a, b), false, a);
  const review = (reference: string, candidate: string) => findFault(photo, photo, async () => JSON.stringify({ same_subject: true, stray_text: false, extra_hands: false, label_present: true, reference, candidate }));
  assert.equal(await review("Body Cream, 50 ml", "BODY CREAM 50ml"), "passed");
  assert.equal(await review("Body Cream", ""), "text");
  assert.equal(await review("--", "--"), "text");
  const hold = { samePerson: true, naturalGrip: true, sameProduct: true, unobstructed: true, noAddedText: true, maxHands: 2, naturalHands: true, allTextMatches: true, labelPresent: true, original: "ATTITUDE, 50 ml", generated: "Attitude 50ml" };
  assert.ok(verifiedHold(JSON.stringify(hold)));
  assert.equal(verifiedHold(JSON.stringify({ ...hold, generated: "Attitud3 50ml" })), false);
  const clip = { ...hold, naturalMovement: true, realInteraction: true, looksReal: true, lipSync: true, continuousSpeech: true, saysLine: true, reference: "Attitude", labels: ["ATTITUDE", "attitude", "Attitude."] };
  assert.equal(clipIssue(JSON.stringify(clip), "speaker"), null);
});

const pack: Pack = { goal: "intro", lang: "en", subject: "Body Cream", detail: "Pear scent", photo: "x", clip: false };
test("harmless lines are kept and unsupplied claims are still dropped", () => {
  for (const line of ["Works best on damp skin", "Hands-free, mess-free mornings", "Feel free to layer it", "Rinse it off and go"])
    assert.equal(honest(line, pack), line);
  for (const line of ["The best body cream", "Works best in India", "Free delivery today", "Mess-free returns", "Hassle-free refunds", "Paraben-free cream", "Guaranteed soft skin", "Cures dry skin", "Take 20% off", "Half off today", "Works best on sale", "No. 1 cream", "Three steps, 30 seconds"])
    assert.equal(honest(line, pack), null, line);
  assert.equal(honest("Paraben-free cream", { ...pack, detail: "Paraben-free" }), "Paraben-free cream");
});

test("a finished ad is judged on the product, never on its own headline", async () => {
  const verdict = { same_subject: true, label_changed: false, reference: "ATTITUDE", candidate: "Attitude", extra_hands: false };
  const review = (change: object) => findAdFault(photo, photo, "Warm light", async () => JSON.stringify({ ...verdict, ...change }));
  assert.equal(await review({}), "passed");
  assert.equal(await review({ reference: "", candidate: "" }), "passed");
  assert.equal(await review({ candidate: "ATTITVDE" }), "text");
  assert.equal(await review({ label_changed: true }), "text");
  assert.equal(await review({ same_subject: false }), "subject");
  assert.equal(await review({ extra_hands: true }), "hands");
  assert.equal(await review({ label_changed: null }), "unchecked");
  assert.equal(await review({ candidate: "" }), "unchecked");
  assert.equal(await findAdFault(photo, photo, "", async () => { throw new Error("down"); }), "unchecked");
});
