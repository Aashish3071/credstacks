import assert from "node:assert/strict";
import { test } from "node:test";
import { metadata, publicAddress, siteUrl } from "../lib/studio/website";
import { planConcepts } from "../lib/studio/story";

test("website import accepts public HTTPS sites and discards tracking parameters", () => {
  assert.equal(siteUrl("store.example.com/shop?ref=abc#x").href, "https://store.example.com/shop");
  for (const value of [
    "https://localhost",
    "http://example.com",
    "https://a:b@example.com",
    "https://127.0.0.1",
    "https://[::1]",
    "https://example.com:5000",
  ])
    assert.throws(() => siteUrl(value));
  for (const ip of [
    "127.0.0.1",
    "10.1.2.3",
    "169.254.169.254",
    "192.168.1.1",
    "172.16.0.1",
    "100.64.1.1",
    "0.0.0.0",
    "::1",
    "224.1.1.1",
  ])
    assert.equal(publicAddress(ip), false);
  assert.ok(publicAddress("93.184.216.34"));
});
test("metadata import extracts bounded plain text for review", () => {
  assert.deepEqual(
    metadata(
      `<title>Fallback</title><meta content='North &amp; South' property='og:site_name'><meta name="description" content="Travel bags">`,
    ),
    { name: "North & South", description: "Travel bags" },
  );
  assert.equal(metadata("<title>Brand</title>").name, "Brand");
});
test("video planning accepts avatar styling and uses the default narrator for voiced concepts", async () => {
  const preferences = { avatar: "Adult host in a linen jacket", voice: "male" as const, description: "Friendly" };
  const shot = {
    action: "Show the new bag on a chair",
    setting: "A bright kitchen with a garden view",
    line: "Take a look at this bag.",
    words: "Bag",
    seconds: 4,
  };
  const concepts = await planConcepts(
    { subject: "Bag", goal: "intro", lang: "en", photo: "photo", detail: "", clip: false },
    "Shop",
    { type: "image/jpeg", bytes: new ArrayBuffer(0) },
    async (_, ask) => {
      assert.deepEqual(JSON.parse(ask).preferences, preferences);
      return JSON.stringify({ concepts: ["Kitchen reveal", "Desk detail", "Travel moment"].map((title,i)=>({ title, plot:"A product introduction: "+title, voice:"female", shots:[{...shot,action:["Lift the new bag from a chair","Open the zip on the new bag","Place the new bag by the door"][i]},shot,shot] })) });
    },
    { voice: true, presenter: true },
    preferences,
  );
  assert.equal(concepts[0].voice, "male");
  assert.equal(concepts[0].presenter, undefined);
});
