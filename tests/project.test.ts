import test from "node:test";
import assert from "node:assert/strict";
import { direction, estimate } from "../lib/studio/project";
import { planConcepts } from "../lib/studio/story";
import { metadata } from "../lib/studio/website";

const pack = {
  subject: "Cold brew",
  detail: "",
  lang: "en" as const,
  goal: "intro" as const,
  photo: "coffee",
  clip: false,
};
const shot = {
  action: "Slowly pour the coffee over ice.",
  setting: "A bright café by the sea.",
  words: "Coffee",
  seconds: 5,
};
const concepts = ["Morning ritual", "Over ice", "At the café"].map((title, i) => ({
  title,
  hook: "Cold brew",
  plot: "A glass of coffee in the sun.",
  shots: Array(3 + i).fill(shot),
}));
const plan = (ideas: unknown[]) =>
  planConcepts(
    pack,
    "Café",
    { type: "image/jpeg", bytes: new ArrayBuffer(1) },
    async (_, ask) => {
      assert.equal(JSON.parse(ask).preferences.direction, "Show the ice");
      return JSON.stringify({ concepts: ideas });
    },
    { voice: false, presenter: false },
    { description: "", avatar: "", direction: "Show the ice" },
  );

test("price each storyboard by its shot count and include the end card in the time", async () => {
  const list = await plan(concepts);
  assert.deepEqual(
    list.map((c) => estimate(c, 4)),
    [
      { credits: 3, seconds: 18, missing: 0 },
      { credits: 4, seconds: 23, missing: 0 },
      { credits: 5, seconds: 28, missing: 1 },
    ],
  );
});
test("conversational planning fails visibly instead of substituting generic cards", async () => {
  await assert.rejects(plan([]), /distinct/);
  await assert.rejects(plan([concepts[0], concepts[0], concepts[2]]), /distinct/);
});
test("follow-up directions refer to the selected concept and keep the original brief", () => {
  const revision = direction(["For Reels", "Focus on the condensation"], concepts[1]);
  assert.match(revision, /For Reels/);
  assert.match(revision, /Over ice/);
  assert.match(revision, /condensation/);
});
test("product import prefers the listing title over the store name", () => {
  const html = '<meta property="og:site_name" content="Shop"><meta property="og:title" content="Coffee">';
  assert.equal(metadata(html).name, "Shop");
  assert.equal(metadata(html, true).name, "Coffee");
});
