import assert from "node:assert/strict";
import test from "node:test";
import * as c from "../lib/studio/credits";
import { readConcept, VIDEO_SECONDS } from "../lib/studio/story";
import { ugcSlots } from "../lib/studio/ugc";

const shots = (...list: number[]) => list.map(seconds => ({ seconds }));
const ugc = shots(...ugcSlots);

test("an image is 1 credit, a 15 second video 7 and a 30 second video 15", () => {
  assert.equal(c.videoCredits(ugc), 15);
  assert.equal(c.videoCredits(shots(4, 4, 4)), 7);
  assert.equal(c.videoCredits(shots(7, 7, 7, 6)), 15);
  // A shot is paid for by itself, and the end card goes with the last one.
  assert.deepEqual(ugc.map((_, n) => c.shotCredits(ugc, n)), [3, 4, 3, 5]);
});

test("no plan or recharge can sell credits below what they cost us, whatever the customer makes", () => {
  const costs: [string, number][] = [["image", c.withFailures(c.staticCost()) / c.IMAGE_CREDITS], ["ugc", c.withFailures(c.ugcCost(ugc)) / c.videoCredits(ugc)]];
  // Every product video the planner can produce: 3 to 5 shots of 4 to 8 seconds, 15 to 30 seconds in all.
  const build = (list: number[]) => {
    const total = list.reduce((a, b) => a + b, c.END_CARD_SECONDS);
    if (list.length >= 3 && total >= VIDEO_SECONDS.least && total <= VIDEO_SECONDS.most)
      costs.push([list.join("+"), c.withFailures(c.productCost(shots(...list))) / c.videoCredits(shots(...list))]);
    if (list.length < 5) for (let n = 4; n <= 8; n++) build([...list, n]);
  };
  build([]);
  const [worst, dollars] = costs.reduce((a, b) => (b[1] > a[1] ? b : a));
  for (const plan of [...c.plans, ...c.recharges]) {
    const each = c.keptFrom(plan.rupees) / plan.credits;
    assert.ok(each > dollars * 1.1, `${plan.name} keeps $${each.toFixed(3)} a credit but ${worst} costs $${dollars.toFixed(3)}`);
  }
});

test("bigger plans cost less a credit, and a recharge never undercuts a plan", () => {
  const each = (p: c.Plan) => p.rupees / p.credits;
  // The small plan has no UGC and is priced to be affordable, so it stands outside the order.
  const full = c.plans.filter(p => p.ugc !== false);
  for (let n = 1; n < full.length; n++) assert.ok(each(full[n]) < each(full[n - 1]));
  for (const r of c.recharges) assert.ok(c.plans.every(p => each(r) > each(p)));
});

test("a product video stays between 15 and 30 seconds, and long lines are paid for", () => {
  const pack = { subject: "Bottle", goal: "intro", lang: "en", adType: "video", photo: "p", detail: "", clip: false } as const;
  const make = (count: number, seconds: number, line?: string) => readConcept({ title: "T", hook: "Bottle", plot: "A bottle on a desk.",
    shots: Array(count).fill({ action: "A hand lifts the bottle.", setting: "A desk by the window", words: "Bottle", seconds, line }) }, pack, undefined, { voice: true, presenter: true })!;
  assert.equal(c.videoSeconds(make(5, 8).shots), 30);
  assert.equal(c.videoSeconds(make(3, 1).shots), 15);
  assert.equal(make(3, 4, "This one opens with a single press and closes again without any fuss at all today").shots[0].seconds, 7);
  const plan = make(5, 8, "This one opens with one press");
  assert.deepEqual(readConcept(plan, pack, undefined, { voice: true, presenter: true }), plan);
  assert.equal(make(3, 5).presenter, undefined);
});
