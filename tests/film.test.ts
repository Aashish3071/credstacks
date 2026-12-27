import assert from "node:assert/strict";
import test from "node:test";
import { keyPrompt, readConcept, shotPrompt } from "../lib/studio/story";
import { filmLook, talkPrompt, useMotion, usePrompt } from "../lib/studio/ugc";

const pack = { subject: "Steel bottle", goal: "intro", lang: "en", photo: "p", detail: "", clip: false } as const;
const shot = {
  action: "A hand lifts the bottle off a wet gym bench.", setting: "A small gym in Pune with a towel on the bench",
  camera: "Close-up, low angle, slow push in.", light: "Early sun from a side window, long soft shadows.", words: "Bottle", seconds: 5,
};

test("the approved action, place, angle and light reach every video and first-frame prompt", () => {
  for (const prompt of [filmLook(shot), shotPrompt(shot, pack.subject), keyPrompt(shot, pack.subject), talkPrompt(shot, 1, "See this lid."), usePrompt(shot), useMotion(shot)])
    for (const part of [shot.action, shot.setting, shot.camera, shot.light]) assert.ok(prompt.includes(part), part);
});

test("a saved plan keeps its camera and light, and later shots inherit the light", () => {
  const { light: _, ...plain } = shot;
  const plan = readConcept({ title: "Gym", hook: "Steel bottle", plot: "A bottle at the gym.", shots: [shot, plain, plain] }, pack)!;
  assert.deepEqual(plan.shots.map(s => s.light), Array(3).fill(shot.light));
  assert.equal(plan.shots[1].camera, shot.camera);
  assert.deepEqual(readConcept(plan, pack), plan);
});

test("plans saved before camera and light existed still work", () => {
  const { camera: _c, light: _l, ...old } = shot;
  const plan = readConcept({ title: "Gym", hook: "Steel bottle", plot: "A bottle at the gym.", shots: [old, old, old] }, pack)!;
  assert.equal("camera" in plan.shots[0] || "light" in plan.shots[0], false);
  assert.ok(!filmLook(old).includes("undefined"));
});
