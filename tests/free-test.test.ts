import { test } from "node:test";
import { strict as assert } from "node:assert";
import { shotBrief, testEstimate, testPlans } from "../lib/studio/free-test";

test("free mode gives an exact three-shot + end-card schedule and zero provider calls/credits", () => {
  assert.deepEqual(testEstimate("ugc"), {providerDollars: 0, studioCredits: 0, shots: 3, seconds: 30});
  assert.deepEqual(testEstimate("static"), {providerDollars: 0, studioCredits: 0, shots: 0, seconds: 0});
  const plans = testPlans("Body cream", "Pear & Amber", "Shop now", "ugc");
  assert.equal(new Set(plans.map(p => p.title)).size, 3);
  for (const p of plans) {
    assert.equal(p.shots.length, 3);
    assert.ok(p.shots.every(s => s.spoken));
    assert.ok(shotBrief(p, "Body cream", "Pear & Amber", 1).includes("Pear & Amber"));
    assert.equal(p.shots[2].caption, "Shop now");
  }
  assert.ok(testPlans("Cream", "", "Shop now", "video").every(p => p.shots.every(s => !s.spoken)));
});
