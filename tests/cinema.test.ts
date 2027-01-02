import assert from "node:assert/strict";
import test from "node:test";
import { holdShot, holdStill, lookChoices, lookIn, pickLook, shotGuide, techniques, withLook } from "../lib/studio/cinema";
import { readBrief, writePrompt } from "../lib/studio/recipes";
import { readConcept } from "../lib/studio/story";

test("every technique a planner can choose is recognised again when the shot is made", () => {
  for (const x of techniques) {
    const field = x.group === "light" || x.group === "colour" ? { light: x.name } : { camera: x.name };
    const said = x.group === "air" ? holdStill(x.name) : holdShot(field, "clip");
    assert.ok(said.includes(x.hold), `${x.name}: ${said}`);
  }
  assert.equal(new Set(techniques.map((x) => x.name)).size, techniques.length);
});

test("one technique per group, and a first picture is never told to move", () => {
  const shot = { camera: "Medium close-up, eye level, slow push in towards the label.", light: "Soft window light from the left." };
  const frame = holdShot(shot, "frame"), clip = holdShot(shot, "clip");
  assert.match(frame, /Medium close-up:.*Eye level:.*Window light:/);
  assert.doesNotMatch(frame, /Push in|Insert|; Close-up/);
  assert.match(clip, /Push in:.*not a zoom/);
  assert.doesNotMatch(clip, /Zoom:|Medium close-up:/, "A moving camera isn't held to its opening size");
  assert.match(holdShot({ camera: "Close-up, low angle, no zoom, tripod" }, "clip"), /Close-up:.*Low angle:.*Still camera:/);
  assert.doesNotMatch(holdShot({ camera: "Close-up, without a push in" }, "clip"), /Push in/);
});

test("the storyboard editor's short labels work", () => {
  assert.match(holdShot({ camera: "Overhead · Medium · Pan" }, "frame"), /Medium shot:.*Top-down:/);
  assert.match(holdShot({ camera: "Overhead · Medium · Pan" }, "clip"), /Pan:/);
  assert.match(holdShot({ camera: "Side view · Wide · Steady" }, "clip"), /Wide shot:.*Side view:.*Still camera:/);
  for (const move of ["Handheld", "Slow push", "Tracking"]) assert.notEqual(holdShot({ camera: "Eye level · Close-up · " + move }, "clip"), holdShot({ camera: "Eye level · Close-up" }, "clip"), move);
});

test("plans without camera or light, and ordinary product words, add nothing", () => {
  assert.equal(holdShot({}, "clip"), "");
  assert.equal(holdShot({ camera: "Something of their own" }, "clip"), "");
  assert.equal(holdStill("A frying pan, a steam iron, scented candle, window cleaner, neon pink lipstick, macronutrients, a wide range"), "");
});

test("each format gets a vocabulary that suits it, and the advertiser's direction comes first", () => {
  for (const use of ["product", "ugc", "still"] as const) {
    assert.match(shotGuide(use), /advertiser's own direction always wins/);
    assert.match(shotGuide(use), /not a style list or a sequence/);
  }
  assert.doesNotMatch(shotGuide("ugc"), /Short arc|Turntable/);
  assert.doesNotMatch(shotGuide("still"), /Push in|Camera move:|Slow motion/);
  assert.match(shotGuide("product"), /Begin "camera"/);
  assert.doesNotMatch(shotGuide("product", false), /Begin "camera"/);
});

test("the named techniques survive the plan reader and reach static prompts, but never an edit", () => {
  const pack = { subject: "Steel bottle", goal: "intro", lang: "en", photo: "p", detail: "", clip: false } as const;
  const shot = { action: "A hand lifts the bottle off the bench.", setting: "A small gym in Pune", camera: "Tabletop level close-up, still camera.", light: "Side light from the left.", words: "Bottle", seconds: 5 };
  const plan = readConcept({ title: "Gym", hook: "Steel bottle", plot: "A bottle at the gym.", shots: [shot, shot, shot] }, pack)!;
  assert.match(holdShot(plan.shots[0], "clip"), /Close-up:.*Tabletop level:.*Still camera:.*Side light:/);

  const complete = { intent: { style: "Top-down picture in hard sunlight", facts: "", audience: "", objective: "", language: "" }, size: "4:5", logo: false };
  const brief = { kind: "image", goal: "intro", scene: "studio", motion: "reveal", subject: "Steel bottle", hasPhoto: true, complete };
  assert.match(writePrompt(readBrief(brief)!), /believable photograph.*Top-down:.*Hard sunlight:/);
  assert.doesNotMatch(writePrompt(readBrief({ ...brief, complete: { ...complete, edit: "Change the headline." } })!), /Camera craft|believable photograph/);
});

test("every look offered in the studio reaches the picture, and one of each kind is kept", () => {
  for (const { looks } of lookChoices("still")) for (const { name } of looks) {
    const hold = techniques.find((x) => x.name === name)!.hold;
    assert.ok(holdStill(withLook("Use soft light and a close-up.", [name])).includes(hold), name);
  }
  assert.ok(!lookChoices("still").some((x) => x.label === "Movement"), "A picture can't move");
  assert.ok(lookChoices("product").some((x) => x.label === "Movement"));
  assert.deepEqual(pickLook(["Window light"], "Golden hour"), ["Golden hour"], "Two lights fight each other");
  assert.deepEqual(pickLook(["Macro", "Window light"], "Macro"), ["Window light"]);
  const full = ["Macro", "Window light", "Symmetry"];
  assert.equal(pickLook(full, "Pastel"), full, "Three at most");
  assert.deepEqual(lookIn(withLook("A calm ad.\nFor mornings.", ["Macro", "Golden hour"])), ["Macro", "Golden hour"]);
  assert.equal(withLook("A calm ad.", []), "A calm ad.");
  assert.deepEqual(lookIn("A calm ad."), []);
});
