import { videoRoute } from "@/lib/studio/routing";
import { firstService, giveBackOne, spendOne } from "@/lib/studio/engine";
import { clipFrames } from "@/lib/studio/frames";
import { answerError, providers, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief, writePrompt } from "@/lib/studio/recipes";
import { whoIs } from "@/lib/studio/server";
import { ownClip } from "./clip";

export const maxDuration = 300;

// Starts one clip on our key, taken from the account's allowance. The job name the page gets back carries the service.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const form = await req.formData();
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "video") throw new Shown("Some choices are missing. Please check the form.", 400);
    if (!photo) throw new Shown("An AI video needs a photo to start from.", 400);
    // The clip starts on the photo and, where the service can, ends on the end card's frame in the brand colour.
    const { first, last } = await clipFrames(Buffer.from(photo.bytes), String(form.get("main") ?? ""));
    const [id, key] = firstService();
    const ref = `pending_${crypto.randomUUID()}`;
    await spendOne(user, "clip", ref);
    let outside: string;
    try {
      const route = videoRoute(brief.subject, brief.motion === "reveal" ? "slow zoom" : "hands");
      // Simple reveals use the existing client-side end-card transition.
      outside = await providers[id].startVideo(key, writePrompt({ ...brief, hasPhoto: true }), first, route === "h3" ? last : undefined, 6, undefined, route);
    } catch (err) {
      await giveBackOne(user, "clip", ref);
      throw err;
    }
    const job = `${id}_${outside}`;
    await ownClip.rename(user, ref, job);
    return Response.json({ job });
  } catch (err) {
    return answerError(err);
  }
}

export async function GET(req: Request) {
  try {
    const { user } = await whoIs(req);
    const { id, key, outside, job } = await ownClip.find(user, new URL(req.url).searchParams.get("job"));
    const state = await providers[id].videoState(key, outside);
    if (state.status === "failed") await giveBackOne(user, "clip", job);
    return Response.json(state);
  } catch (err) {
    return answerError(err);
  }
}
