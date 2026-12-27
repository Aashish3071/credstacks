import assert from "node:assert/strict";
import test from "node:test";
import { timed } from "../lib/studio/sound";

test("captions keep the script's words and take only the timing from the transcript", () => {
  const heard = [{ text: "dekho", start: 0.4, end: 0.8 }, { text: "ye", start: 0.9, end: 1.4 }];
  assert.deepEqual(timed("Dekhiye yeh", heard, 5), [{ text: "Dekhiye", start: 0.4 }, { text: "yeh", start: 0.9 }]);
  // A different word count spreads the script over the time someone is speaking.
  const spread = timed("ek do teen chaar", heard, 5);
  assert.equal(spread[0].start, 0.4);
  assert.ok(spread[3].start > spread[2].start && spread[3].start < 1.4);
  assert.deepEqual(timed("one two", [], 4).map(w => w.start), [0, 2]);
});
