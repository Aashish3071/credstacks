import { readDirection, type Direction } from "./direction";

const words = (s:string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const same = (a:string,b:string) => words(a).join(" ") === words(b).join(" ");
function overlap(a:string,b:string) {
  const x = new Set(words(a)), y = new Set(words(b));
  return [...x].filter(t=>y.has(t)).length / Math.max(1,Math.min(x.size,y.size));
}

// Send only a short record of the last few campaigns for this product.
export function recentDirections(raw: unknown): Direction[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0,6).flatMap(v=>{
    const d = readDirection(v);
    if (!d) return [];
    return [{...d, scene:d.scene.slice(0,220), support:"", cta:""}];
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
      let penalty = 0;
      for (const [i,p] of history.entries()) {
        if ((!prefs.exact && same(d.headline,p.headline)) ||
            (!prefs.exact && same(d.scene.slice(0,220),p.scene))) return Infinity;
        const repeatedOpening = same(words(d.headline).slice(0,2).join(" "),words(p.headline).slice(0,2).join(" "));
        const similar = overlap(d.scene,p.scene);
        penalty += (Number(repeatedOpening)*10 + overlap(d.headline,p.headline)*4 +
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
