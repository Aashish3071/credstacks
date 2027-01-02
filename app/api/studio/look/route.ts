import { countListening } from "@/lib/studio/engine";
import { LOOK_RULES, MOST_FRAME_BYTES, MOST_FRAMES, readLook, type LookAsk } from "@/lib/studio/clip-look";
import { aiOn, answerError, fmVideo, freeModelOn, notAvailable, Shown, think } from "@/lib/studio/providers";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 60;

// Watches an uploaded clip from a few frames and its spoken words, and says how to edit it. See look.ts.
export async function POST(req: Request) {
  try {
    const who = await whoIs(req);
    if (Number(req.headers.get("content-length")) > 700_000) throw new Shown("That video is too large to look at.", 413);
    const ask = (await req.json()) as LookAsk;
    const frames = Array.isArray(ask?.frames) ? ask.frames.slice(0, MOST_FRAMES) : [];
    const scenes = Array.isArray(ask?.scenes) ? ask.scenes.slice(0, 30) : [];
    if (!frames.length || !scenes.length) throw new Shown("Nothing to look at.", 400);
    const photos = frames.map((f) => {
      const bytes = Buffer.from(String(f?.jpeg ?? ""), "base64");
      if (bytes.length < 200 || bytes.length > MOST_FRAME_BYTES || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Shown("A frame couldn’t be read.", 400);
      return { type: "image/jpeg", bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer };
    });
    if (!aiOn() && !freeModelOn()) throw notAvailable();
    await countListening(who);
    const facts = {
      seconds: Number(ask.seconds) || 0,
      foundText: ask.foundText === true,
      frameTimes: frames.map((f) => Math.round(Number(f.at) * 10) / 10),
      scenes: scenes.map((s) => ({ from: Number(s.from) || 0, to: Number(s.to) || 0, said: String(s.said ?? "").slice(0, 300) })),
    };
    const look = readLook(JSON.parse(await think(LOOK_RULES, JSON.stringify(facts), photos, undefined, fmVideo())), scenes.length);
    if (!look) throw new Shown("The video couldn’t be analysed. Please try again.");
    return Response.json(look, { headers: { "Cache-Control": "no-store" } });
  } catch (err) { return answerError(err); }
}
