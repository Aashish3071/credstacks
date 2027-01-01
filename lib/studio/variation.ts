import { treatments, readDirection, type Direction } from "./direction";

const words = (s:string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const same = (a:string,b:string) => words(a).join(" ") === words(b).join(" ");
function overlap(a:string,b:string) {
  const x = new Set(words(a)), y = new Set(words(b));
  return [...x].filter(t=>y.has(t)).length / Math.max(1,Math.min(x.size,y.size));
}

// Older ads have only prose. Recover obvious visual cues for repeat detection.
export function visualProfile(d:Direction) {
  const scene=d.scene.toLowerCase();
  const treatment=d.treatment ?? (
    /\b(applying|applies|demonstrat\w*|in use|blending on)\b/.test(scene) ? "demonstration" :
    /\b(portrait|model|woman|man)\b/.test(scene) ? "portrait" :
    /\b(macro|texture|swatch|smear)\b/.test(scene) ? "texture" :
    /\b(illustrat\w*|graphic|collage)\b/.test(scene) ? "graphic" :
    /\b(lifestyle|routine|bathroom|handbag)\b/.test(scene) ? "lifestyle" :
    /\b(pack ?shot|still life|pedestal|studio)\b/.test(scene) ? "editorial" : undefined);
  const camera=d.camera ?? (/overhead|flat[ -]?lay|top.down/.test(scene) ? "overhead" :
    /macro|extreme close/.test(scene) ? "macro" : /low.angle|from below/.test(scene) ? "low-angle" :
    /diagonal|angled|oblique/.test(scene) ? "oblique" : undefined);
  const presentation=d.presentation ?? (treatment==="demonstration" ? "in-use" :
    /holding|in hand|gripping/.test(scene) ? "held" :
    /standalone|pack ?shot|pedestal|isolated/.test(scene) ? "standalone" : undefined);
  return {treatment,camera,presentation};
}

export function campaignBrief(previous:Direction[]) {
  const history=previous.map(visualProfile);
  return {
    explore:treatments.filter(t=>!history.slice(0,4).some(p=>p.treatment===t)),
    recentVisuals:history.slice(0,4)
  };
}

function visualPenalty(d:Direction,p:Direction) {
  const a=visualProfile(d),b=visualProfile(p);
  return (a.treatment && a.treatment===b.treatment ? 18:0)
    + (a.camera && a.camera===b.camera ? 7:0)
    + (a.presentation && a.presentation===b.presentation ? 13:0);
}

// Send only a short record of the last few campaigns for this product.
export function recentDirections(raw: unknown): Direction[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0,6).flatMap(v=>{
    const d = readDirection(v);
    if (!d) return [];
    return [{...d,...visualProfile(d), scene:d.scene.slice(0,220), support:"", cta:""}];
  });
}

export const placements = (["top","bottom"] as const).flatMap(position =>
  (["left","center","right"] as const).map(align=>({position,align})));
export const place = (d:Pick<Direction,"position"|"align">) => d.position+"-"+d.align;

export function preferences(style:string) {
  const ink = style.match(/(?:in |use |^|\s)(white|black|#[a-f0-9]{6})(?=\s+(?:text|type|letters|lettering|headline|copy|hook|font|typography)\b)|(?:text|type|letters|lettering|headline|copy|hook|font|typography)\s+(?:in |colour |color )?(white|black|#[a-f0-9]{6})/i);
  const color = (ink?.[1] ?? ink?.[2])?.toLowerCase();
  return {
    ink: color==="white" ? "#ffffff" : color==="black" ? "#000000" : color,
    font: /\b(?:sans|serif|condensed|font|typeface|typography)\b/i.test(style),
    fixed: /\b(?:top|bottom|left|right|cent(?:er|re)(?:ed)?)\b/i.test(style),
    exact: /(?:headline|hook|copy|text|say|write)\s*(?:reads?|must be|exactly|is|:)?\s*["“']/i.test(style)
  };
}

export function selectCampaign(ideas:Direction[], previous:Direction[], style:string) {
  const prefs = preferences(style);
  const result:Direction[] = [];
  const remaining = ideas.slice();
  while (remaining.length) {
    const history = [...result,...previous];
    const score = (d:Direction) => {
      const generic=/\b(?:power moves?|game changer|elevate|unleash|discover the|meet your new|say hello to|level up|like never before|redefine)\b/i;
      const fragments=(s:string)=>/^[^.!?]{1,26}[.!]\s+[^.!?]{1,26}[.!]?$/.test(s);
      let penalty=prefs.exact ? 0 :
        Number(generic.test(d.headline))*25 + Number(fragments(d.headline))*6 +
        Number(!!d.support && overlap(d.headline,d.support)>.7)*9 +
        Number(d.headline.length>54)*5;
      for (const [i,p] of history.entries()) {
        if ((!prefs.exact && same(d.headline,p.headline)) ||
            (!prefs.exact && same(d.scene.slice(0,220),p.scene))) return Infinity;
        const repeatedOpening = same(words(d.headline).slice(0,2).join(" "),words(p.headline).slice(0,2).join(" "));
        const similar = overlap(d.scene,p.scene);
        if(!prefs.exact && fragments(d.headline) && fragments(p.headline)) penalty+=10/(i+1);
        if(!prefs.exact && similar>.85 && words(p.scene).length>7 && words(d.scene).length>7) return Infinity;
        penalty += (visualPenalty(d,p) + Number(repeatedOpening)*10 + overlap(d.headline,p.headline)*4 +
          similar*6 + Number(same(d.title,p.title))*5 + Number(place(d)===place(p))*2 + Number(p.font===d.font))/(1+i);
      }
      return penalty;
    };
    remaining.sort((a,b)=>score(a)-score(b));
    const best = remaining.shift()!;
    if (!Number.isFinite(score(best))) break;
    const next = {...best};
    if (!prefs.font) {
      const fonts = [best.font, "serif","condensed","sans"] as const;
      next.font = fonts.find(f=>!history.slice(0,2).some(p=>p.font===f)) ?? best.font;
    }
    if (!prefs.fixed) {
      const available = [best,...placements].filter(d=>!history.slice(0,5).some(p=>place(p)===place(d)));
      const slot = available.find(d=>d.position!==history[0]?.position) ?? available[0];
      next.align = slot.align;
      next.position = slot.position;
    }
    result.unshift(next);
  }
  return result.reverse();
}
