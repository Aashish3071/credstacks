import assert from "node:assert/strict";
import test from "node:test";
import sitemap from "../app/sitemap";
import config from "../next.config";
import { site } from "../lib/site";

test("no page in the sitemap is redirected away", async () => {
  const old = (await config.redirects!()).filter((r) => !r.has).map((r) => r.source);
  const paths = sitemap().map((p) => p.url.replace(site.url, "") || "/");
  assert.deepEqual(paths.filter((p) => old.includes(p)), []);
  assert.equal(new Set(paths).size, paths.length);
});
