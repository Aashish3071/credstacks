import { after } from "next/server";
import { allowance, replaceShot, canMake, keepWorking, stalled, startPack, tryAgain } from "@/lib/studio/engine";
import { answerError, Shown } from "@/lib/studio/providers";
import { readPack } from "@/lib/studio/recipes";
import { readConcept } from "@/lib/studio/story";
import { isId, readData, whoIs } from "@/lib/studio/server";

// The work goes on after the answer is sent, for as long as Vercel allows one request to run.
export const maxDuration = 300;

// Starts a pack, or makes one failed ad again.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const who = { user };
    const body = await readData(req);
    let items;
    if (isId(body.replace) && isId(body.expected) && typeof body.index === "number" && Number.isInteger(body.index) && typeof body.revision === "number" && Number.isSafeInteger(body.revision))
      items = [await replaceShot(who, body.replace, body.index, body.expected, body.revision)];
    else if (isId(body.again)) items = [await tryAgain(who, body.again, typeof body.expectedCredits === "number" ? body.expectedCredits : undefined)];
    else {
      const pack = readPack(body);
      if (!pack || !isId(pack.photo)) throw new Shown("Some choices are missing. Please check the form.", 400);
      // A product video: the concept they chose, checked again here because it came back from the browser.
      if (body.story !== undefined) {
        const story = readConcept(body.story, pack, undefined, canMake());
        if (!story) throw new Shown("That video plan couldn’t be read. Choose a concept again.", 400);
        pack.story = story;
      }
      items = await startPack(who, pack, typeof body.request === "string" && /^[0-9a-f]{24}$/.test(body.request) ? body.request : null);
    }
    after(() => keepWorking(who));
    return Response.json(items);
  } catch (err) {
    return answerError(err);
  }
}

// News about ads that are being made, and what is left of the allowance. Also restarts work that has stopped.
export async function GET(req: Request) {
  try {
    const { pool, user } = await whoIs(req);
    const who = { user };
    const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(isId).slice(0, 100);
    const [items, left, stuck] = await Promise.all([
      ids.length ? pool.query("select data from studio_items where user_id = $1 and id = any($2)", [user, ids]).then((r) => r.rows.map((row) => row.data)) : [],
      allowance(user),
      stalled(who),
    ]);
    if (stuck) after(() => keepWorking(who));
    return Response.json({ items, left });
  } catch (err) {
    return answerError(err);
  }
}
