import { countListening } from "@/lib/studio/engine";
import { aiOn, answerError, freeModelOn, hear, notAvailable, Shown } from "@/lib/studio/providers";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 60;
// A minute of speech at 16 kHz in one channel is just under 2 MB.
const MOST = 2_100_000;

export async function POST(req: Request) {
  try {
    const who = await whoIs(req);
    if (Number(req.headers.get("content-length")) > MOST) throw new Shown("Use up to 60 seconds of video.", 413);
    const sound = new Uint8Array(await req.arrayBuffer());
    const tag = (at: number) => String.fromCharCode(...sound.subarray(at, at + 4));
    if (sound.length > MOST) throw new Shown("Use up to 60 seconds of video.", 413);
    if (sound.length < 1000 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Shown("That sound couldn’t be read.", 400);
    if (!aiOn() && !freeModelOn()) throw notAvailable();
    await countListening(who);
    const words = await hear(sound);
    if (!words.length) throw new Shown("No clear speech was heard. Type the captions instead.", 422);
    return Response.json({ words }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) { return answerError(err); }
}
