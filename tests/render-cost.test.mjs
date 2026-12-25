import assert from "node:assert/strict";
import test from "node:test";
import { reconcile } from "../scripts/render-cost.mjs";

test("charges count unique attempts and unresolved costs remain unknown", async () => {
  const events = [
    { provider: "fal", request: "a" }, { provider: "fal", request: "a" },
    { provider: "fal", request: "retry" }, { provider: "openrouter", request: "b", usd: 0.01 },
    { provider: "fal", request: null },
  ];
  const result = await reconcile(events, async ids => {
    assert.deepEqual(ids, ["a", "retry"]);
    return [{ request_id: "a", cost_total: 0.20 }, { request_id: "retry", cost_total: 0.03 }];
  });
  assert.equal(result.missing, 1);
  assert.equal(result.requests.length, 4);
  assert.equal(result.knownUSD.toFixed(2), "0.24");
});

import { economics } from "../scripts/render-cost.mjs";
test("margin projections need a complete bill and explicit overhead", () => {
  const result = { missing: 0, requests: [{}], knownUSD: 1.5 };
  assert.equal(economics(result, 20, 5, 0.5).projectedMarginPercent, 50);
  assert.equal(economics({ ...result, missing: 1 }, 20, 5, 0.5), null);
  assert.equal(economics(result, 20, 5, NaN), null);
});
