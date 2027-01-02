import test from "node:test";
import assert from "node:assert/strict";
import { checked, kindOf, sameAvatar, unfinished, withScene } from "../lib/studio/board";
import { autoEdit, cutSilences, pickStyle } from "../lib/studio/auto-edit";
import { uploadedDoc } from "../lib/studio/video-upload";
import type { Doc } from "../lib/studio/doc";
import type { Project } from "../lib/studio/project";
import type { Concept } from "../lib/studio/story";
import type { Item } from "../lib/studio/store";

const pack = { subject: "Clay mask", detail: "", lang: "en" as const, goal: "intro" as const, photo: "a".repeat(24), clip: false };
const shot = (n: number) => ({ action: "Hands lift the jar slowly into the light.", setting: "A bright bathroom shelf by the window.", words: "Clay mask " + ["one","two","three"][n-1], seconds: 5, line: "This is the clay mask for dry days." });
const idea: Concept = { title: "Shelf", hook: "Clay mask one", plot: "The jar on a shelf.", shots: [shot(1), shot(2), shot(3)], voice: "female", music: "soft piano" };
const ugcPack = { ...pack, adType: "ugc" as const };
const ugcIdea: Concept = { ...idea, presenter: "An adult woman with short curls and a denim shirt.", creator: "Zoe", cta: "Shop now",
  shots: [{ ...shot(1), view: "speaker", seconds: 9, camera: "Eye level close-up" }, { ...shot(2), view: "application", seconds: 9, camera: "Overhead close-up" }, { ...shot(3), view: "speaker", seconds: 9, camera: "Eye level medium" }] };

test("My ads sorts every video into static, product video, UGC or edited", () => {
  const doc = { texts: [] } as unknown as Doc;
  assert.equal(kindOf({ kind: "image", doc }), "static");
  assert.equal(kindOf({ kind: "video", doc }), "video");
  assert.equal(kindOf({ kind: "video", doc: { ...doc, handsOn: true } }), "ugc");
  assert.equal(kindOf({ kind: "video", doc: { ...doc, handsOn: true }, parentId: "x" }), "edit");
  assert.equal(kindOf({ kind: "video", doc: { ...doc, uploadedVideo: true } }), "edit");
});
test("only storyboards nobody generated are offered to continue", () => {
  const plan = (id: string, item?: string) => ({ id, item }) as Project;
  const items = [{ id: "v1", project: "b" }] as Item[];
  assert.deepEqual(unfinished([plan("a"), plan("b"), plan("c", "gone")], items).map((p) => p.id), ["a"]);
});
test("a changed scene is checked and moved, and the opening words follow the first scene", () => {
  const next = withScene(idea, pack, 2, 0, { ...idea.shots[2], words: "Cool clay", line: "Cool clay for hot days." });
  assert.equal(next.shots[0].words, "Cool clay");
  assert.equal(next.hook, "Cool clay");
  assert.equal(next.shots.length, 3);
  assert.throws(() => withScene(idea, pack, 0, 0, { ...idea.shots[0], line: "I used it for years and it cured my skin." }), /24 words|reviews/);
  assert.throws(() => withScene(idea, pack, 0, 0, { ...idea.shots[0], words: "Now 50% off" }), /words on screen/);
  assert.throws(() => withScene(idea, pack, 0, 0, { ...idea.shots[0], action: "Lift" }), /15 characters/);
});
test("a UGC scene change keeps the ad at 27 seconds plus the end card", () => {
  const next = withScene(ugcIdea, ugcPack, 1, 1, { ...ugcIdea.shots[1], seconds: 4 });
  assert.equal(next.shots.reduce((n, s) => n + s.seconds, 0), 27);
  assert.equal(next.shots[1].talk, false);
  assert.ok(checked(next, ugcPack));
  assert.throws(() => checked({ ...ugcIdea, presenter: "Short" }, ugcPack), /20 characters/);
  assert.throws(() => checked({ ...ugcIdea, cta: "Cures acne in 2 days" }, ugcPack), /end card/);
});
test("new ideas keep the avatar the person chose", () => {
  const [kept] = sameAvatar([{ ...ugcIdea, creator: "Maya", presenter: "Someone else entirely, an adult man." }], ugcIdea);
  assert.equal(kept.creator, "Zoe");
  assert.equal(kept.presenter, ugcIdea.presenter);
});

const heard = (words: [string, number][]) => words.map(([text, start]) => ({ text, start, end: start + 0.3 }));
test("auto editing cuts the pauses from an uploaded clip and keeps the words in time", () => {
  const doc = uploadedDoc([{ blob: "clip", seconds: 12 }], "poster") as Doc;
  const words = heard([["Dry", 2], ["skin?", 2.4], ["Try", 6], ["this", 6.4], ["mask.", 6.8]]);
  const { doc: cut, heard: moved, cut: saved } = cutSilences(doc, words);
  assert.equal(cut.shots!.length, 2);
  assert.equal(cut.shots![0].sourceStart, 1.75);
  assert.ok(saved > 7);
  assert.ok(moved.every((w) => w.start >= 0 && w.start < cut.shots!.reduce((n, s) => n + s.seconds, 0)));
  const done = autoEdit(doc, words);
  assert.equal(done.doc.shots!.map((s) => s.words).join(" "), "Dry skin? Try this mask.");
  assert.equal(done.style, "layers");
  assert.equal(cutSilences(doc, []).doc, doc);
});
test("auto editing picks a style from what is said", () => {
  assert.equal(pickStyle("Get 20% off this week", 4), "billboard");
  assert.equal(pickStyle("Three tips for a first routine", 5), "notes");
  assert.equal(pickStyle("this mask is what my skin needed all winter long honestly", 3), "gold");
  assert.equal(pickStyle("This mask feels calm", 6), "layers");
});

test("Auto finds pauses from loudness, text already on screen, and scene changes", async () => {
  const { loudSpans, textBands, sceneCuts, signature, splitAtCuts } = await import("../lib/studio/auto-edit");
  const rate = 1000, s = new Float32Array(rate * 6);
  for (let i = 0; i < s.length; i++) { const t = i / rate; s[i] = (t < 2 || t > 4.5 ? 0.4 : 0.002) * Math.sin(i); }
  const spans = loudSpans(s, rate);
  assert.equal(spans.length, 2);
  assert.ok(spans[0].end > 1.9 && spans[0].end < 2.1 && spans[1].start > 4.4 && spans[1].start < 4.6);
  const frame = (text: boolean, shade = 120) => {
    const width = 96, height = 96, data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4, letter = text && y > 76 && y < 86 && x > 10 && x < 86 && (x % 4 < 2);
      const v = letter ? 255 : shade + Math.round(20 * Math.sin(x / 9 + y / 11));
      data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
    }
    return { data, width, height };
  };
  assert.deepEqual(textBands([frame(true), frame(true), frame(true)]), ["bottom"]);
  assert.deepEqual(textBands([frame(false), frame(false)]), []);
  const looks = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((at) => ({ at, sig: signature(frame(false, at < 2.2 ? 40 : 200)) }));
  assert.deepEqual(sceneCuts(looks), [2.25]);
  const doc = uploadedDoc([{ blob: "v", seconds: 6 }], "p") as Doc;
  const split = splitAtCuts(doc, [2.25]);
  assert.deepEqual(split.shots!.map((x) => [x.sourceStart ?? 0, x.seconds]), [[0, 2.25], [2.25, 3.75]]);
});

test("The AI's read of a clip is checked before it is used", async () => {
  const { readLook, LOOK_RULES } = await import("../lib/studio/clip-look");
  assert.ok(LOOK_RULES.includes("billboard (") && LOOK_RULES.includes("Never invent"));
  assert.deepEqual(readLook({ onScreenText: false, style: "Billboard", keep: [true, false], why: "A price is said." }, 2), { onScreenText: false, style: "billboard", keep: [true, false], why: "A price is said." });
  assert.equal(readLook({ onScreenText: true, style: "gold", keep: [true] }, 1)!.style, null);
  assert.equal(readLook({ style: "sparkles" }, 1)!.style, null);
  assert.deepEqual(readLook({ keep: [false, false] }, 2)!.keep, [true, true]);
  assert.deepEqual(readLook({ keep: [false] }, 3)!.keep, [true, true, true]);
  assert.equal(readLook("nope", 1), null);
});

test("effects copy only what is said, keep the camera inside the clip and cut filler words", async () => {
  const { addEffects, clearEffects, cues, hasEffects, popAge, popIn, setEffects, synth, zoomAt } = await import("../lib/studio/effects");
  const doc = uploadedDoc([{ blob: "clip", seconds: 12 }], "poster") as Doc;
  const done = autoEdit(doc, heard([["Now", 1], ["just", 1.4], ["499", 1.8], ["rupees.", 2.2], ["um", 2.6], ["Buy", 3], ["it", 3.4], ["today.", 3.8]]));
  assert.equal(done.doc.shots!.map((s) => s.words).join(" "), "Now just 499 rupees. Buy it today.");
  assert.equal(done.doc.shots!.length, 2);
  assert.equal(popIn(done.doc.shots![0])!.pop, "499 rupees");
  const edited = addEffects(done.doc);
  assert.ok(hasEffects(edited) && cues(edited).some((c) => c.sound === "pop"));
  for (const shot of edited.shots!) for (let t = 0; t < shot.seconds; t += 0.1) { const z = zoomAt(shot, t); assert.ok(z >= 1 && z <= 1.2); }
  assert.ok(addEffects(done.doc, true).shots!.every((s) => !s.fx!.pop && s.fx!.move !== "beat"));
  assert.ok(!hasEffects(clearEffects(edited)));
  const first = edited.shots![0], at = first.fx!.popAt! + 0.5;
  assert.ok(popAge(edited, first, at) !== null && popAge(edited, first, first.fx!.popAt! + 3) === null);
  assert.equal(popAge({ ...edited, editStyle: { id: "gold" } }, first, at), null);
  assert.ok(popAge({ ...setEffects(edited, 0, { pop: "Today only" }), editStyle: { id: "gold" } }, setEffects(edited, 0, { pop: "Today only" }).shots![0], at) !== null);
  for (const sound of ["whoosh", "pop", "hit"] as const) { const wave = synth(sound, 48000); assert.ok(wave.every((v) => Math.abs(v) <= 1) && wave.some((v) => Math.abs(v) > 0.05)); }
});
