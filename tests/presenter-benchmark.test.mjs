import test from "node:test";
import assert from "node:assert/strict";
import { comparison, requests } from "../scripts/presenter-benchmark.mjs";

const good = { identity: true, grip: true, label: true, speech: true, lipSync: true };
const bad = { ...good, label: false };
test("a cheaper model loses when it needs a label retry", () => {
  const compare = (frame, kling) => comparison([{ seconds: 7, frame, kling }]).lowestCostPassingModel;
  assert.equal(compare([good], [good]), "frame");
  assert.equal(compare([bad, good], [good]), "kling");
  assert.equal(compare([bad], [bad]), null);
  assert.throws(() => compare([{}], [good]));
});
test("both models receive identical public benchmark media", () => {
  const { frame, kling } = requests("https://example.org/p.jpg", "https://example.org/v.mp3");
  assert.equal(frame.body.input.image_url, kling.body.image_url);
  assert.equal(frame.body.input.audio_url, kling.body.audio_url);
  assert.throws(() => requests("https://example.org/p.jpg?token=abc", "https://example.org/v.mp3"));
});
