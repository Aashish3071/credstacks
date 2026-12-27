import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { imageRoute, videoRoute, visionModel } from "../lib/studio/routing";
import { ourKeys, providers, openRouterVision } from "../lib/studio/providers";
import { makeSingleImage } from "../lib/studio/single-image";
import type { Brief } from "../lib/studio/recipes";

const photo = { type: "image/jpeg", bytes: new ArrayBuffer(8) };
const brief: Brief = { kind: "image", scene: "studio", motion: "reveal", goal: "intro", subject: "wooden chair", business: "", color: "#ffffff", hasPhoto: true };
const ok = (value: unknown) => Response.json(value);

test("capabilities take precedence over unit price", () => {
  assert.equal(imageRoute("chair", "daylight"), "flux");
  assert.equal(imageRoute("chair", "daylight", true), "nano");
  for (const s of ["labelled bottle", "skincare", "car", "designer watch"]) assert.equal(imageRoute(s, "studio"), "nano");
  assert.equal(videoRoute("shoe", "slow zoom"), "longcat");
  assert.equal(videoRoute("shoe", "hands turn it"), "h3");
  assert.equal(videoRoute("shoe", "pan", true, true), "avatar");
  assert.equal(videoRoute("shoe", "pan", true, true, true), "h3");
  assert.equal(videoRoute("shoe", "unknown"), "h3");
});

test("prefer fal while retaining old job credentials", t => {
  const old = process.env;
  process.env = { NODE_ENV: "test", FAL_KEY:"fal", OPENROUTER_API_KEY:"or", FREEMODEL_API_KEY:"old" };
  t.after(() => { process.env = old; });
  assert.deepEqual(Object.keys(ourKeys()), ["fal","freemodel"]);
});

test("queue submissions, polling and result requests use the same model family", async t => {
  const calls: string[] = [];
  const audio = { ...photo, type: "audio/mpeg" };
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (String(url).startsWith("https://fal.media/")) return new Response("clip");
    calls.push(url);
    if (init?.method === "POST") {
      const body = JSON.parse(String(init.body));
      if (url.includes("longcat")) assert.equal(body.num_frames,150);
      if (url.includes("kling")) assert.match(body.audio_url,/^data:audio/);
      if (url.includes("h3")) assert.ok(body.end_image_url && body.target_audio_url);
      return ok({request_id:"example123"});
    }
    return ok({status:"COMPLETED",video:{url:"https://fal.media/test"}});
  });
  for (const [model, family] of [["longcat","fal-ai/longcat-video"],["avatar","fal-ai/kling-video"],["h3","minimax/h3-max"]] as const) {
    calls.length = 0;
    const job = await providers.fal.startVideo("key", "move", photo, model === "h3" ? photo : undefined, 5, model === "longcat" ? undefined : audio, model);
    assert.equal((await providers.fal.videoState("key",job)).status,"ready");
    await providers.fal.videoFile("key",job);
    assert.equal(calls.length,3);
    assert.ok(calls.every(url => url.startsWith("https://queue.fal.run/" + family + "/")));
    assert.equal(calls[1],calls[2]+"/status");
    assert.ok(calls[2].endsWith("/requests/example123"));
  }
  await providers.fal.videoState("key","legacy123");
  assert.match(calls.at(-1)!,/minimax\/h3-max/);
  await assert.rejects(providers.fal.videoState("key","lc_../bad"));
});

test("OpenRouter receives structured multimodal messages, without fal credentials", async t => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url,"https://openrouter.ai/api/v1/chat/completions");
    assert.equal(new Headers(init.headers).get("Authorization"),"Bearer test");
    const body = JSON.parse(String(init.body));
    assert.equal(body.model,visionModel);
    assert.equal(body.messages[1].content.length,3);
    assert.equal(body.response_format.type,"json_object");
    return ok({ choices:[{message:{content:"{}"}}] });
  });
  assert.equal(await openRouterVision("test","rules","compare",[photo,photo]),"{}");
});

test("quality checks cap correction at one and never repeat after an ambiguous failure", async t => {
  const old = process.env;
  process.env = { NODE_ENV: "test", OPENROUTER_API_KEY:"test" };
  t.after(() => { process.env = old; });
  const jpg = await sharp({create:{width:20,height:20,channels:3,background:"white"}}).jpeg().toBuffer();
  const input = { ...photo, bytes:new Uint8Array(jpg).buffer };
  const media: string[] = [];
  let mode = "repair";
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (String(url).startsWith("https://fal.media/")) return new Response(new Uint8Array(jpg));
    if (url.startsWith("https://openrouter.ai/")) {
      const content = mode === "bad" ? "{}" : JSON.stringify({same_subject:mode==="repair" && media.length===2,stray_text:false,extra_hands:false,label_present:false,reference:"",candidate:""});
      return ok({choices:[{message:{content}}]});
    }
    media.push(url);
    if (mode === "timeout") throw new Error("timeout");
    return ok({images:[{url:"https://fal.media/test"}]});
  });
  const run = () => makeSingleImage("fal","test",brief,input);
  await run();
  assert.deepEqual(media,["https://fal.run/fal-ai/flux-2/klein/9b/edit","https://fal.run/google/nano-banana-2.1/edit"]);
  for (mode of ["mismatch","bad","timeout"]) {
    media.length=0;
    await assert.rejects(run());
    assert.equal(media.length,mode==="mismatch"?2:1);
  }
});
