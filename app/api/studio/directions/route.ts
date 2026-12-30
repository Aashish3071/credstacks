import { artRules, readIdeas, readIntent } from "@/lib/studio/direction";
import { countImageRound } from "@/lib/studio/engine";
import { answerError, readPhoto, Shown, think } from "@/lib/studio/providers";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 90;
export async function POST(req: Request) {
  try {
    const who = await whoIs(req);
    const form = await req.formData();
    const subject = String(form.get("subject") || "").trim().slice(0,100);
    const photo = await readPhoto(form);
    let intent;
    try { intent = readIntent(JSON.parse(String(form.get("intent")))); }
    catch { throw new Shown("Check your brief.",400); }
    if (!subject) throw new Shown("Enter a product or service.",400);
    await countImageRound(who);
    const raw = await think(artRules,JSON.stringify({subject,...intent}),photo ? [photo] : []);
    const ideas = readIdeasSafe(raw);
    if (!ideas.length) throw new Shown("Couldn’t create three distinct concepts. Revise the brief or use your own direction.");
    return Response.json({ ideas },{headers:{"Cache-Control":"no-store"}});
  } catch (err) { return answerError(err); }
}
function readIdeasSafe(raw: string) {
  try { return readIdeas(raw); } catch { return []; }
}
