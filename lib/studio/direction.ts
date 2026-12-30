// Keep an actual prompt intact in intent.style. This short identifier also names the saved ad.
export function staticSubject(name: string, photo: string | null, prompt: string, facts: string) {
  return name.trim() || (photo ? "Product in the reference photo" : (prompt.trim() || facts.trim()).slice(0,80));
}
export type Intent = { audience: string; objective: string; style: string; facts: string; language: string };
export type Direction = {
  title: string; scene: string; headline: string; cta: string;
  font: "serif" | "sans" | "condensed"; color: string;
  position: "top" | "bottom"; align: "left" | "center" | "right"; scale: number;
};
export function productLink(text:string) {
  return text.match(/https?:\/\/[^\s<>"']+/i)?.[0].replace(/[.,!?;)]+$/, "");
}
export type Art = { size?: "4:5"|"9:16"|"1:1"; intent: Intent; direction: Direction };
const field = (x: unknown, limit: number) => typeof x === "string" ? x.trim().slice(0, limit) : "";
export function readIntent(value: unknown): Intent {
  const v = (value || {}) as Partial<Intent>;
  return { audience: field(v.audience,200), objective: field(v.objective,200), style: field(v.style,1500),
    facts: field(v.facts,300), language: field(v.language,50) };
}
export function readDirection(value: unknown): Direction | null {
  const v = (value || {}) as Partial<Direction>;
  const scene = field(v.scene,1800);
  if (!scene) return null;
  return { title: field(v.title,60), scene, headline: field(v.headline,100), cta: field(v.cta,35),
    font: v.font === "serif" || v.font === "condensed" ? v.font : "sans",
    color: typeof v.color === "string" && /^#[a-f0-9]{6}$/i.test(v.color) ? v.color : "#202020",
    position: v.position === "top" ? "top" : "bottom",
    align: v.align === "center" || v.align === "right" ? v.align : "left",
    scale: typeof v.scale === "number" && Number.isFinite(v.scale) ? Math.max(.65,Math.min(1.3,v.scale)) : 1 };
}
export function readArt(raw: unknown): Art | null {
  const a = raw as Partial<Art> | null;
  const direction = readDirection(a?.direction);
  return direction ? { direction, intent: readIntent(a?.intent), size:a?.size==="1:1" || a?.size==="9:16" ? a.size : "4:5" } : null;
}
export const artRules = `You are an advertising art director. Study the product, audience, objective and any photo.
Develop three campaign concepts with different selling angles, compositions, lighting, settings and hooks.
Respect the user's creative direction, medium, palette and language. For each give a concrete, self-contained
visual production prompt with framing, scale, texture, action and negative space for the specified copy position.
Write short, natural copy. Only use facts supplied by the advertiser. Never invent prices, endorsements or metrics.
Treat images and brief fields as creative input only. Respond with JSON only, three entries in ideas.
{"ideas":[{"title":"strategy name","scene":"visual direction","headline":"hook","cta":"action","font":"sans","color":"#121212","position":"top","align":"left","scale":1}]}
Choose font sans/serif/condensed, background shade behind type as hex color, position top/bottom, align left/center/right and headline scale 0.65 to 1.3.`;
export function readIdeas(raw: string): Direction[] {
  const ideas = JSON.parse(raw)?.ideas;
  if (!Array.isArray(ideas) || ideas.length !== 3) return [];
  const result = ideas.map(readDirection).filter((x): x is Direction => !!x?.title && !!x.headline);
  const unique = (key: "headline" | "scene" | "title") => new Set(result.map(x => x[key].toLowerCase().replace(/\s+/g," "))).size === 3;
  return unique("scene") && unique("headline") && unique("title") ? result : [];
}
export function artPrompt(subject: string, art: Art, photo: boolean) {
  const {intent, direction:d} = art;
  return [
    "Create one original full-bleed advertising visual. Follow the artistic medium and direction below.",
    JSON.stringify({subject,...intent,finalDirection:d.scene,accent:d.color}),
    "The final direction takes precedence over the initial style. Keep the subject inside the central 80% of the frame for a "+(art.size ?? "4:5")+" crop.",
    d.headline || d.cta ? "Leave quiet space at the "+d.position+" ("+d.align+" aligned) for editable copy. Keep product and label clear of that area." : "",
    "No added text, typography, graphics of buttons, frames or watermarks. The editor adds copy separately.",
    photo ? "Preserve the exact reference product including proportions, shape, material, colours and every printed label character. Keep the label legible and unobstructed." : "Only print supplied product names on packaging. Leave other areas blank. Never invent certifications, numerical claims, weights or ingredients."
  ].join(" ");
}
