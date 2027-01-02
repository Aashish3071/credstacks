import { preferences } from "@/lib/studio/variation";
import { claimRisks, autoRules, artRules, readIdeas, readIntent } from "@/lib/studio/direction";
import { shotGuide } from "@/lib/studio/cinema";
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
    const auto = form.get("mode") === "auto";
    const size = form.get("size");
    const aspect = size === "9:16" || size === "1:1" ? size : "4:5";
    const fixedHook = auto && preferences(intent.style).exact;
    const rules = fixedHook ? autoRules : artRules;
    const raw = await think(rules+shotGuide("still"),JSON.stringify({subject,aspect,...intent}),photo ? [photo] : []);
    const candidates=readIdeasSafe(raw,fixedHook);
    const safe=candidates.filter(d=>!claimRisks([d.headline,d.support,d.cta].join(". "),subject+" "+intent.facts).length);
    if(candidates.length && safe.length<(auto?1:3)) throw new Shown("Some claims lacked support. Add verified details under product facts or request different copy.",400);
    const ideas = auto ? safe.slice(0,1) : safe;
    if (auto && !ideas.length) throw new Shown("Couldn’t design this ad. Try again or choose manual copy and layout.");
    if (!auto && ideas.length!==3) throw new Shown("Couldn’t create three distinct concepts. Revise the brief or use your own direction.");
    return Response.json({ ideas },{headers:{"Cache-Control":"no-store"}});
  } catch (err) { return answerError(err); }
}
function readIdeasSafe(raw: string, single: boolean) {
  try { return readIdeas(raw,single); } catch { return []; }
}
