import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import sharp from "sharp";
import { aiOn, image, speak, startVideo, think, videoFile, videoState } from "../lib/studio/providers";
import type { Brief } from "../lib/studio/recipes";
import { clipLength, models } from "../lib/studio/routing";
import { makeSingleImage } from "../lib/studio/single-image";

// Nothing here reaches the network. The answers have the shapes the gateway package expects.
process.env.AI_GATEWAY_API_KEY = "test";
const photo = { type: "image/jpeg", bytes: new ArrayBuffer(0) };
before(async () => {
  photo.bytes = new Uint8Array(await sharp({ create: { width: 20, height: 20, channels: 3, background: "white" } }).jpeg().toBuffer()).buffer;
});
const lent = { url: "https://files.example/a.jpg", type: "image/jpeg" };
type Call = { path: string; model: string | null; body: Record<string, any> };
let calls: Call[] = [];
beforeEach(() => { calls = []; });
const answer = (t: { mock: typeof import("node:test").mock }, reply: (call: Call) => unknown) =>
  t.mock.method(globalThis, "fetch", async (url: string | URL, init: RequestInit = {}) => {
    const at = new URL(String(url));
    if (at.hostname === "files.example") return new Response("clip");
    assert.equal(at.hostname, "ai-gateway.vercel.sh");
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer test");
    const headers = new Headers(init.headers);
    const call = { path: at.pathname.replace(/^\/v\d+\/ai/, ""), model: headers.get("ai-model-id") ?? headers.get("ai-language-model-id"), body: JSON.parse(String(init.body)) };
    calls.push(call);
    const value = reply(call);
    return value instanceof Response ? value : Response.json(value);
  });

test("only gateway models are listed, and none is Veo", () => {
  for (const id of Object.values(models)) assert.match(id, /^[a-z]+\/[a-z0-9.-]+$/);
  assert.ok(!Object.values(models).some(id => /veo|^google\/(?!gemini)/.test(id)));
  assert.deepEqual([4, 6.9, 7, 20].map(clipLength), [5, 7, 7, 15]);
});

test("AI is on with a key or on Vercel, and the off switch wins", t => {
  const old = process.env;
  t.after(() => { process.env = old; });
  for (const [env, on] of [[{}, false], [{ VERCEL: "1" }, true], [{ AI_GATEWAY_API_KEY: "k" }, true], [{ VERCEL: "1", STUDIO_AI_OFF: "1" }, false], [{ FAL_KEY: "k" }, false]] as const) {
    process.env = { NODE_ENV: "test", ...env };
    assert.equal(aiOn(), on);
  }
});

test("a talking clip sends the sheet, product and voice as references, by address", async t => {
  answer(t, ({ path }) => path.endsWith("/start") ? { operation: { gatewayJobId: "job_example1" } }
    : { status: "completed", videos: [{ type: "url", url: "https://files.example/clip.mp4", mediaType: "video/mp4" }] });
  const job = await startVideo({ model: models.presenter, prompt: "talk", seconds: 6.6, references: [lent, { url: "https://files.example/line.mp3", type: "audio/mpeg" }] });
  assert.equal(job, "job_example1");
  assert.equal(calls[0].model, "heygen/heygen-video-1");
  assert.equal(calls[0].body.duration, 7);
  assert.equal(calls[0].body.aspectRatio, "9:16");
  assert.deepEqual(calls[0].body.inputReferences.map((r: any) => [r.type, r.mediaType]), [["url", "image/jpeg"], ["url", "audio/mpeg"]]);
  assert.equal((await videoState(models.presenter, job)).status, "ready");
  assert.deepEqual(calls[1].body.operation, { gatewayJobId: job });
  assert.equal(Buffer.from(await videoFile(models.presenter, job)).toString(), "clip");
});

test("a product clip sends its first and last frame, never references", async t => {
  answer(t, () => ({ operation: { gatewayJobId: "job_example2" } }));
  await startVideo({ model: models.product, prompt: "pan", seconds: 4, first: lent, last: lent });
  assert.equal(calls[0].model, "minimax/minimax-h3-max");
  assert.equal(calls[0].body.duration, 5);
  assert.deepEqual(calls[0].body.frameImages.map((f: any) => f.frameType), ["first_frame", "last_frame"]);
  assert.equal(calls[0].body.inputReferences, undefined);
});

test("job names and models from outside are refused before any request", async t => {
  answer(t, () => ({}));
  await assert.rejects(videoState(models.product, "../x"));
  await assert.rejects(videoState("google/veo-3.1", "job_example1"));
  assert.equal(calls.length, 0);
});

test("a paid request is sent once, and an empty balance reads as not available", async t => {
  let status = 402;
  answer(t, () => Response.json({ error: { message: "Insufficient credits", type: "insufficient_funds" } }, { status }));
  await assert.rejects(image("a chair"), /aren’t available/);
  status = 500;
  await assert.rejects(image("a chair"), /had a problem/);
  status = 429;
  await assert.rejects(speak("Hello", "voice", "en"), /busy/);
  await assert.rejects(startVideo({ model: models.product, prompt: "x", seconds: 5, first: lent }), /busy/);
  assert.equal(calls.length, 4);
});

const said = (text: string) => ({ content: [{ type: "text", text }], finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } }, warnings: [] });
test("answers are cut down to their JSON, with photos and the clip attached", async t => {
  answer(t, () => said("```json\n{\"a\":1}\n```"));
  assert.equal(await think("rules", "compare", [photo, photo], new Uint8Array([1, 2, 3])), "{\"a\":1}");
  assert.equal(calls[0].model, models.vision);
  const files = JSON.stringify(calls[0].body.prompt).match(/"mediaType":"[^"]+"/g);
  assert.deepEqual(files, ['"mediaType":"image/jpeg"', '"mediaType":"image/jpeg"', '"mediaType":"video/mp4"']);
});

test("quality checks cap correction at one and never repeat after an ambiguous failure", async t => {
  const brief: Brief = { kind: "image", scene: "studio", motion: "reveal", goal: "intro", subject: "wooden chair", business: "", color: "#ffffff", hasPhoto: true };
  let mode = "repair", made = 0;
  answer(t, ({ path }) => {
    if (path.includes("language-model"))
      return said(mode === "bad" ? "{}" : JSON.stringify({ same_subject: mode === "repair" && made === 2, stray_text: false, extra_hands: false, label_present: false, reference: "", candidate: "" }));
    made++;
    if (mode === "timeout") throw new Error("timeout");
    return { images: [Buffer.from(photo.bytes).toString("base64")] };
  });
  await makeSingleImage(brief, photo);
  assert.equal(made, 2);
  assert.ok(calls.filter(c => c.path.includes("image")).every(c => c.model === models.image));
  for (mode of ["mismatch", "bad", "timeout"]) {
    made = 0;
    await assert.rejects(makeSingleImage(brief, photo));
    assert.equal(made, mode === "mismatch" ? 2 : 1);
  }
});

test("a normal static ad is compared with its photo, remade once, and never delivered with a known change", async t => {
  const brief: Brief = { kind: "image", scene: "studio", motion: "reveal", goal: "intro", subject: "wooden chair", business: "", color: "#ffffff", hasPhoto: true, complete: { size: "1:1", logo: false, intent: { style: "Warm light" } } as Brief["complete"] };
  let mode = "", made = 0;
  answer(t, ({ path }) => {
    if (path.includes("language-model")) {
      if (mode === "down") throw new Error("timeout");
      return said(JSON.stringify({ same_subject: mode === "good" || (mode === "repair" && made === 2), label_changed: mode === "small" ? null : false, extra_hands: false, reference: "", candidate: "" }).replace('"same_subject":false', mode === "small" ? '"same_subject":true' : '"same_subject":false'));
    }
    made++;
    return { images: [Buffer.from(photo.bytes).toString("base64")] };
  });
  for (const [name, pictures, result] of [["good", 1, "passed"], ["repair", 2, "passed"], ["small", 1, "unchecked"], ["down", 1, "unchecked"]] as const) {
    mode = name; made = 0;
    let check = "";
    await makeSingleImage(brief, photo, undefined, null, null, undefined, c => { check = c; });
    assert.deepEqual([name, made, check], [name, pictures, result]);
  }
  mode = "mismatch"; made = 0;
  await assert.rejects(makeSingleImage(brief, photo), /credit has been returned/);
  assert.equal(made, 2);
  // Nothing to compare with, so no check is paid for.
  made = 0; calls.length = 0;
  await makeSingleImage(brief, null);
  assert.deepEqual([made, calls.length], [1, 1]);
});
