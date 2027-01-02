import assert from "node:assert/strict";
import test from "node:test";
import * as c from "../lib/studio/credits";
import { LATE_SECONDS, readConcept, VIDEO_SECONDS } from "../lib/studio/story";
import { ugcSlots } from "../lib/studio/ugc";

const shots = (...list: number[]) => list.map(seconds => ({ seconds }));
const ugc = shots(...ugcSlots);

test("an image is 1 credit, a product video 9 or 18 and a UGC video 15", () => {
  assert.equal(c.videoCredits(ugc, true), 15);
  assert.equal(c.videoCredits(shots(4, 4, 4), false), 9);
  assert.equal(c.videoCredits(shots(7, 7, 7, 6), false), 18);
  // A shot is paid for by itself, and the end card goes with the last one.
  assert.deepEqual(ugc.map((_, n) => c.shotCredits(ugc, n, true)), [4, 3, 4, 4]);
});

// Every product video the planner can produce: 3 to 5 shots of 4 to 8 seconds, 15 to 30 seconds in all.
const shapes: number[][] = [];
const build = (list: number[]) => {
  const total = list.reduce((a, b) => a + b, c.END_CARD_SECONDS);
  if (list.length >= 3 && total >= VIDEO_SECONDS.least && total <= VIDEO_SECONDS.most) shapes.push(list);
  if (list.length < 5) for (let n = 4; n <= 8; n++) build([...list, n]);
};
build([]);
const cheapest = Math.min(...[...c.plans, ...c.recharges].map((p) => c.keptFrom(p.rupees) / p.credits));

test("no plan or recharge can sell credits below what they cost us, whatever the customer makes", () => {
  const costs: [string, number][] = [
    ["image", c.staticCost() / c.IMAGE_CREDITS],
    ["ugc", c.ugcCost(ugc) / c.videoCredits(ugc, true)],
    ["single clip", c.productCost(shots(c.SINGLE_CLIP_SECONDS)) / c.SINGLE_CLIP_CREDITS],
    ...shapes.map((list): [string, number] => [list.join("+"), c.productCost(shots(...list)) / c.videoCredits(shots(...list), false)]),
  ];
  const [worst, dollars] = costs.reduce((a, b) => (b[1] > a[1] ? b : a));
  assert.ok(cheapest > dollars * 1.2, `we keep $${cheapest.toFixed(3)} a credit but ${worst} costs $${dollars.toFixed(3)}`);
});

test("a bad month still covers its AI bill", () => {
  // The rupee at its weakest of 2026, two in five attempts failing, and lines that run three seconds over what was paid for.
  const bad = 99.82 / c.RUPEES_PER_DOLLAR;
  const longest = (list: number[]) => Math.max(...list.map((_, i) => c.productCost(shots(...list.map((s, n) => (n === i ? s + LATE_SECONDS : s))), 0.4)));
  // The presenter model's page is unclear on whether its three reference pictures are charged. Here they are.
  const people = c.ugcCost(ugc, 0.4) + 3 * 3 * 0.04 * 1.4 * (1 + c.CARD_MARKUP);
  for (const each of [people / c.videoCredits(ugc, true), ...shapes.map((l) => longest(l) / c.videoCredits(shots(...l), false))])
    assert.ok(cheapest > each * bad, `we keep $${cheapest.toFixed(3)} a credit and a bad month costs $${(each * bad).toFixed(3)}`);
});

test("free storyboards can't eat a plan", () => {
  for (const plan of c.plans) assert.ok(c.roundsFor(plan.credits) * c.cost.plan * (1 + c.CARD_MARKUP) < c.keptFrom(plan.rupees) * 0.12);
});

test("bigger plans cost less a credit, and a recharge never undercuts a plan", () => {
  const each = (p: c.Plan) => p.rupees / p.credits;
  for (let n = 1; n < c.plans.length; n++) assert.ok(each(c.plans[n]) < each(c.plans[n - 1]));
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

test("only accounts without a credit limit skip the monthly concept limit", () => {
  assert.equal(c.roundsFor(0), 10);
  assert.equal(c.roundsFor(30), 20);
  assert.equal(c.roundsFor(0, true), Infinity);
});
