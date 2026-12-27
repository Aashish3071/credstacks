import assert from "node:assert/strict";
import test from "node:test";
import { AI_LABEL, draw } from "../lib/studio/draw";
import { asEndCard, newDoc, type Pen, type Size } from "../lib/studio/doc";

// A canvas that only remembers the words drawn on it.
function written(ai: boolean, size: Size, opts: Parameters<typeof draw>[5], card = false) {
  const said: string[] = [];
  const pen = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (own, name) => name in own ? own[name as string]
      : name === "measureText" ? (text: string) => ({ width: text.length })
      : name === "fillText" ? (text: string) => said.push(text)
      : name === "createLinearGradient" ? () => ({ addColorStop() {} })
      : () => {},
  }) as unknown as Pen;
  const doc = newDoc({ layout: "minimal", font: "sans", main: "#111111", on: "#ffffff", logo: null, media: null,
    name: "Example", headline: "Plain cup", detail: "", cta: "Shop" });
  draw(pen, 1080, { ...(card ? asEndCard({ ...doc, ai }) : { ...doc, ai }) }, size, { media: null, logo: null }, opts);
  return said;
}

test("every frame with an AI presenter says so, with or without captions, in every size", () => {
  for (const size of ["9:16", "4:5", "1:1"] as const) {
    for (const caption of ["Take a closer look", ""])
      assert.equal(written(true, size, { index: 0, time: 1, caption }).filter(t => t === AI_LABEL).length, 1);
    assert.ok(written(true, size, { layer: "words", time: 0 }, true).includes(AI_LABEL));
  }
});
test("ads without an AI presenter are not labelled", () => {
  assert.equal(written(false, "9:16", { index: 0, time: 1, caption: "Hello" }).includes(AI_LABEL), false);
});
