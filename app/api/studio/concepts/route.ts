import { concepts } from "@/lib/studio/engine";
import { answerError, Shown } from "@/lib/studio/providers";
import { readPack } from "@/lib/studio/recipes";
import { isId, readData, whoIs } from "@/lib/studio/server";

export const maxDuration = 60;

// Three concepts for a product video, each a few shots with captions. Nothing is made or counted yet.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const data = await readData(req);
    const pack = readPack(data);
    if (!pack || !isId(pack.photo)) throw new Shown("Some choices are missing. Please check the form.", 400);
    return Response.json({ concepts: await concepts({ user }, pack, typeof data.direction === "string" ? data.direction.slice(0,2400) : undefined) });
  } catch (err) {
    return answerError(err);
  }
}
