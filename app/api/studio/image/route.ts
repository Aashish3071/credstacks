import { answerError, pick, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief, writePrompt } from "@/lib/studio/recipes";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const { provider, key } = await pick(form.get("provider"));
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "image") throw new Shown("Some choices are missing. Please check the form.", 400);
    const made = await provider.image(key, writePrompt({ ...brief, hasPhoto: !!photo }), photo);
    if (made instanceof Response && !made.ok) throw new Shown("The finished picture couldn't be downloaded. Please try again.");
    // Streamed, because Vercel caps ordinary answers at 4.5 MB.
    const body = made instanceof Response ? made.body : new Blob([made]).stream();
    return new Response(body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
  } catch (err) {
    return answerError(err);
  }
}
