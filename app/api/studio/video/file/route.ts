import { answerError, providers } from "@/lib/studio/providers";
import { whoIs } from "@/lib/studio/server";
import { ownClip } from "../clip";

export const maxDuration = 300;

export async function GET(req: Request) {
  try {
    const { user } = await whoIs(req);
    const { id, key, outside } = await ownClip.find(user, new URL(req.url).searchParams.get("job"));
    const file = await providers[id].videoFile(key, outside);
    return new Response(file.body, { headers: { "Content-Type": "video/mp4", "Cache-Control": "no-store" } });
  } catch (err) {
    return answerError(err);
  }
}
