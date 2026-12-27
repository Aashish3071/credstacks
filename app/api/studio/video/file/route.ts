import { answerError, videoFile } from "@/lib/studio/providers";
import { models } from "@/lib/studio/routing";
import { whoIs } from "@/lib/studio/server";
import { ownClip } from "../clip";

export const maxDuration = 300;

export async function GET(req: Request) {
  try {
    const { user } = await whoIs(req);
    const { outside } = await ownClip.find(user, new URL(req.url).searchParams.get("job"));
    const file = await videoFile(models.product, outside);
    // Streamed, because Vercel caps ordinary answers at 4.5 MB.
    return new Response(new Blob([new Uint8Array(file)]).stream(), { headers: { "Content-Type": "video/mp4", "Cache-Control": "no-store" } });
  } catch (err) {
    return answerError(err);
  }
}
