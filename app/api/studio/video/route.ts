import { answerError, pick, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief, writePrompt } from "@/lib/studio/recipes";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const { provider, key } = await pick(form.get("provider"));
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "video") throw new Shown("Some choices are missing. Please check the form.", 400);
    if (!photo) throw new Shown("An AI video needs a photo to start from.", 400);
    return Response.json({ job: await provider.startVideo(key, writePrompt({ ...brief, hasPhoto: true }), photo) });
  } catch (err) {
    return answerError(err);
  }
}

export async function GET(req: Request) {
  try {
    const query = new URL(req.url).searchParams;
    const { provider, key } = await pick(query.get("provider"));
    return Response.json(await provider.videoState(key, query.get("job") ?? ""));
  } catch (err) {
    return answerError(err);
  }
}
