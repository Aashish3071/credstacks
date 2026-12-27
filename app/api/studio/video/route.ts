import { giveBackOne, spendOne, startSingleClip } from "@/lib/studio/engine";
import { answerError, readPhoto, Shown, videoState } from "@/lib/studio/providers";
import { readBrief } from "@/lib/studio/recipes";
import { models } from "@/lib/studio/routing";
import { whoIs } from "@/lib/studio/server";
import { ownClip } from "./clip";

export const maxDuration = 300;

// Starts one clip, paid from the account's credits.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const form = await req.formData();
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "video") throw new Shown("Some choices are missing. Please check the form.", 400);
    if (!photo) throw new Shown("An AI video needs a photo to start from.", 400);
    const ref = `pending_${crypto.randomUUID()}`;
    await spendOne(user, "clip", ref);
    let outside: string;
    try {
      outside = await startSingleClip(user, brief, photo, String(form.get("main") ?? ""));
    } catch (err) {
      await giveBackOne(user, ref);
      throw err;
    }
    const job = ownClip.name(outside);
    await ownClip.rename(user, ref, job);
    return Response.json({ job });
  } catch (err) {
    return answerError(err);
  }
}

export async function GET(req: Request) {
  try {
    const { user } = await whoIs(req);
    const { outside, job } = await ownClip.find(user, new URL(req.url).searchParams.get("job"));
    const state = await videoState(models.product, outside);
    if (state.status === "failed") await giveBackOne(user, job);
    return Response.json(state);
  } catch (err) {
    return answerError(err);
  }
}
