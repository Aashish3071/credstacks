import { after } from "next/server";
import { allowance, keepWorking, stalled, startPack, tryAgain } from "@/lib/studio/engine";
import { answerError, Shown, theirKeys } from "@/lib/studio/providers";
import { readPack } from "@/lib/studio/recipes";
import { isId, readData, whoIs } from "@/lib/studio/server";

// The work goes on after the answer is sent, for as long as Vercel allows one request to run.
export const maxDuration = 300;

// Starts a pack, or makes one failed ad again.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const who = { user, keys: await theirKeys() };
    const body = await readData(req);
    let items;
    if (isId(body.again)) items = [await tryAgain(who, body.again)];
    else {
      const pack = readPack(body);
      if (!pack || !isId(pack.photo)) throw new Shown("Some choices are missing. Please check the form.", 400);
      items = await startPack(who, pack, body.source, typeof body.request === "string" && /^[0-9a-f]{24}$/.test(body.request) ? body.request : null);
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
    const who = { user, keys: await theirKeys() };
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
