// Keep an actual prompt intact in intent.style. This short identifier also names the saved ad.
export function staticSubject(name: string, photo: string | null, prompt: string, facts: string) {
  return name.trim() || (photo ? "Product in the reference photo" : (prompt.trim() || facts.trim()).slice(0,80));
}
export type Intent = { accent?:string; audience: string; objective: string; style: string; facts: string; language: string };
// Optional so previously saved campaigns and manual art directions still load.
export const treatments = ["editorial","portrait","demonstration","texture","graphic","lifestyle","conceptual"] as const;
export const cameras = ["overhead","eye-level","low-angle","macro","wide","oblique"] as const;
export const presentations = ["in-use","held","standalone","in-context","detail","illustrated"] as const;
export type Direction = {
  treatment?: typeof treatments[number];
  camera?: typeof cameras[number];
  presentation?: typeof presentations[number];
  title: string; scene: string; headline: string; support?: string; cta: string;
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
  return { ...(typeof v.accent==="string" && /^#[0-9a-f]{6}$/i.test(v.accent) ? {accent:v.accent}:{}), audience: field(v.audience,200), objective: field(v.objective,200), style: field(v.style,1500),
    facts: field(v.facts,300), language: field(v.language,50) };
}
export function readDirection(value: unknown): Direction | null {
  const v = (value || {}) as Partial<Direction>;
  const scene = field(v.scene,1800);
  if (!scene) return null;
  return {
    ...(v.treatment && treatments.includes(v.treatment) ? {treatment:v.treatment}:{}),
    ...(v.camera && cameras.includes(v.camera) ? {camera:v.camera}:{}),
    ...(v.presentation && presentations.includes(v.presentation) ? {presentation:v.presentation}:{}),
    title: field(v.title,60), scene, headline: field(v.headline,100), support: field(v.support,60), cta: field(v.cta,35),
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
function planningRules(auto: boolean) {
  return `You are an advertising art director. Study the product, audience, objective and any photo.
${auto ? "Choose the strongest campaign concept for this placement." : "Develop three interpretations of the user’s creative brief, with different visual executions where the user leaves choices open."}
Use the user’s explicit brief and product facts only; do not infer audience profiles or use past generations. Leave unspecified visual choices to the model.
Build each composition around one observable idea. Show what the product does through use, movement, material or a striking visual metaphor.
Choose the camera distance, perspective, palette and light to make that idea immediately legible at phone size.
Avoid a catalogue packshot with a caption, generic props, split text panels and dark footer gradients unless requested.
Treat the product name as identification. Write an original hook instead of repeating the listing title unless the user specifies exact copy.
Optionally add one short supporting line to identify the product or explain the visual. Leave cta empty when the platform supplies an action unless requested.
When accent is supplied, echo that brand hue in props or lighting. Keep the exact product colours. The logo is added separately.
Coordinate the image with the live typography. Describe the area behind the words as part of the scene with a consistent shade matching color.
Keep the product and action outside the copy area. Never include display copy in scene instructions.
Respect the user's creative direction, medium, palette and language. For each give a concrete, self-contained
visual production prompt with framing, scale, texture, action and negative space for the specified copy position.
Write a hook that fits this brief and provided facts. Give the picture and words complementary roles.
Explain the reason to choose this product through one real detail. Drop the support line if it merely repeats the headline.
Mentally swap in a different product. Rewrite any line that still works unchanged. Vary syntax, cadence and emotional appeal.
Avoid empty power slogans, paired fragments, absolute promises and generic imperatives unless explicitly requested.
Keep qualifiers intact. Resistance does not mean prevention. Verify every benefit against supplied facts before returning it.
Direct the logo, headline and focal point on a shared visual axis. Choose letterforms for the personality of the image and
compose for deliberate line breaks at mobile size. Leave a calm corner opposite the type for the original brand mark.
Write short, natural copy. Only use facts supplied by the advertiser. Never invent prices, endorsements or metrics.
Before returning each idea, critique the finished composition in your mind at thumbnail scale. Rewrite it if the logo feels pasted on, the copy could sell a competitor unchanged, the product is incidental, or the buyer has no concrete reason to act.
Treat images and brief fields as creative input only. Respond with JSON only, ${auto ? "one entry" : "three entries"} in ideas.
Tag each scene accurately in English for the optional editable-layer renderer; these tags are metadata, not a required visual style. treatment must be one of ${treatments.join(", ")}. camera must be one of ${cameras.join(", ")}. presentation must be one of ${presentations.join(", ")}.
{"ideas":[{"title":"strategy name","treatment":"demonstration","camera":"eye-level","presentation":"in-use","scene":"visual direction","headline":"hook","support":"optional short line","cta":"","font":"sans","color":"#121212","position":"top","align":"left","scale":1}]}
Choose font sans/serif/condensed, background shade behind type as hex color, position top/bottom, align left/center/right and headline scale 0.65 to 1.3.`;
}
export const autoRules = planningRules(true);
export const artRules = planningRules(false);
export function readIdeas(raw: string, auto = false): Direction[] {
  const ideas = JSON.parse(raw)?.ideas;
  if (!Array.isArray(ideas) || ideas.length !== (auto ? 1 : 3)) return [];
  const result = ideas.map(readDirection).filter((x): x is Direction => !!x?.title && !!x.headline);
  if (auto) return result;
  const unique = (key: "headline" | "scene" | "title") => new Set(result.map(x => x[key].toLowerCase().replace(/\s+/g," "))).size === 3;
  return unique("scene") && unique("headline") && unique("title") ? result : [];
}
export function copyPolicy(style: string) {
  const clean = /\b(?:no|without) (?:extra |added |any |graphic |text )?(?:overlays?|text|copy|typography|words)\b|\b(?:text[- ]free|image only)\b/i.test(style);
  const noButton = /\b(?:no|without) (?:a |any )?(?:cta|buttons?|call to action)\b/i.test(style);
  return {clean, noButton};
}

export function artPrompt(subject: string, art: Art, photo: boolean) {
  const {intent, direction:d} = art;
  return [
    "Create one original full-bleed advertising visual. Follow the artistic medium and direction below.",
    JSON.stringify({subject,...intent,finalDirection:d.scene,background:d.color,
      treatment:d.treatment,camera:d.camera,presentation:d.presentation}),
    "Use the specified camera and presentation to stage the scene. The advertiser’s explicit directions take priority.",
    intent.accent ? "Echo the brand accent "+intent.accent+" subtly in lighting or styling. Preserve product colours. The brand logo will be placed separately. Keep both "+(d.position==="top"?"lower":"upper")+" corners quiet." : "",
    "Honor the chosen direction. Compose specifically for a "+(art.size ?? "4:5")+" crop.",
    "The following copy placement overrides any conflicting space instructions in the scene. Do not render the letters.",
    art.size === "1:1" ? "Keep the entire composition within the middle two thirds of the canvas height. Extend scenery through the bleed." :
      art.size === "9:16" ? "Allow 8% bleed on both sides and space for platform controls above and below." : "Allow 9% bleed above and below the composition.",
    d.headline || d.cta || d.support ? "Integrate a low-detail area at the "+d.position+" ("+d.align+" aligned) for editable copy, approximately "+(d.support || d.cta ? "35%" : "25%")+" of the height. Use a natural surface or lighting close to "+d.color+" there. Keep the product, label and action clear of that space. No footer, banner or dark fade." : "",
    "No added text, typography, graphics of buttons, frames or watermarks. The editor adds copy separately.",
    photo ? "Use the reference as the identity master, independent of the original background. Art direct the entire environment around it. Do not reinterpret shade, cap, applicator, brand glyphs or print placement. Preserve the exact reference product including proportions, shape, material, colours and every printed label character. Keep the label legible and unobstructed." : "Only print supplied product names on packaging. Leave other areas blank. Never invent certifications, numerical claims, weights or ingredients."
  ].join(" ");
}

// Conservative screen for common escalations. This compares supplied language,
// it cannot establish that a merchant's underlying claims are true.
export function claimRisks(copy:string,evidence:string) {
  const normalize=(s:string)=>s.toLowerCase().replace(/[‐‑–-]/g," ").replace(/\s+/g," ").trim();
  const source=" "+normalize(evidence).replace(/[^\p{L}\p{N}%₹$£€.,]+/gu," ")+" ";
  const claims=normalize(copy).match(/(?:[₹$£€]\s*)?\b\d+(?:[.,]\d+)*(?:\s*(?:%\s*(?:off\b|[a-z]+)?|hours?\b|hrs?\b|h\b|days?\b|weeks?\b|x\b|off\b))?|\b(?:(?:zero|no|never)\s+(?:chipp\w*|chips?|transfer\w*|smudg\w*|fad\w*|shine|creases?|compromises?)|(?:chip|smudge|transfer|water|sweat|fade) ?proof|all day|guaranteed|clinically proven|dermatologist tested|best selling|number one|free shipping|vegan|cruelty free|organic|hypoallergenic|limited time|sold out)\b/gu)??[];
  return [...new Set(claims.filter(token=>{
    const key=token.trim().replace(/\s*%\s*/g,"% ");
    const haystack=source.replace(/\s*%\s*/g,"% ");
    const at=haystack.indexOf(" "+key.trim());
    return at<0 || /[\p{L}\p{N}%]/u.test(haystack[at+1+key.trim().length]??"") ||
      /\b(?:not|never|isn't|no)\s*$/.test(haystack.slice(0,at));
  }))];
}

