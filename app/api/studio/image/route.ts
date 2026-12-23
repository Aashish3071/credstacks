import { firstService, giveBackOne, newRef, spendOne } from "@/lib/studio/engine";
import { answerError, providers, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief, writePrompt } from "@/lib/studio/recipes";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 300;

// One picture, made on our key and taken from the account's allowance. A failed picture is given back.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const form = await req.formData();
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "image") throw new Shown("Some choices are missing. Please check the form.", 400);
    const [id, key] = firstService();
    const ref = newRef();
    await spendOne(user, "image", ref);
    try {
      const made = await providers[id].image(key, writePrompt({ ...brief, hasPhoto: !!photo }), photo);
      if (made instanceof Response && !made.ok) throw new Shown("The finished picture couldn’t be downloaded. Please try again.");
      // Streamed, because Vercel caps ordinary answers at 4.5 MB.
      const body = made instanceof Response ? made.body : new Blob([made]).stream();
      return new Response(body, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
    } catch (err) {
      await giveBackOne(user, "image", ref);
      throw err;
    }
  } catch (err) {
    return answerError(err);
  }
}
