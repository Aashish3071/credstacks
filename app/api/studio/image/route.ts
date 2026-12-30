import { makeSingleImage } from "@/lib/studio/single-image";
import { giveBackOne, newRef, spendOne } from "@/lib/studio/engine";
import { answerError, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief } from "@/lib/studio/recipes";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 300;

// One picture, paid from the account's credits. A failed picture is given back.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const form = await req.formData();
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "image") throw new Shown("Some choices are missing. Please check the form.", 400);
    if (brief.art && brief.hasPhoto && !photo) throw new Shown("Add the reference photo again.", 400);
    const ref = newRef();
    await spendOne(user, "image", ref);
    try {
      const made = await makeSingleImage(brief, photo);
      // Streamed, because Vercel caps ordinary answers at 4.5 MB.
      return new Response(new Blob([new Uint8Array(made)]).stream(), { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
    } catch (err) {
      await giveBackOne(user, ref);
      throw err;
    }
  } catch (err) {
    return answerError(err);
  }
}
