// Only the brief establishes claims. A scent, colour or variant is not an ingredient.
export function creativeBrief(subject: string, detail = "") {
  const care = /\b(cream|lotion|serum|moisturi[sz]er|shampoo|cleanser)\b/i.test(subject);
  const drink = /\b(coffee|tea|juice|soda|drink|cold brew)\b/i.test(subject);
  const wear = /\b(shoe|shoes|sneakers?|bag|watch|shirt|dress)\b/i.test(subject);
  const setting = care ? "a bathroom shelf in window light, folded linen, a soft reflection in stone"
    : drink ? "a breakfast counter in morning light with a glass and natural condensation"
    : wear ? "a dressing mirror by a doorway, warm directional light on fabric"
    : "a real location where this item is used, with a single relevant prop";
  const ingredient = detail.match(/^(?:ingredients?|contains)\s*[:–-]\s*(.{2,32})$/i)?.[1];
  return [
    { title: "Recognition", motivation: "What is it?", scene: "Premium pack shot, seamless tonal sweep, controlled rim light, realistic contact shadow. Use a frontal 85mm view." },
    { title: "Routine", motivation: "Where does it fit in my day?", scene: "Editorial lifestyle photo at " + setting + ". Show one believable interaction in context. Preserve the product silhouette." },
    { title: ingredient ? "Ingredient" : "Detail", motivation: "What makes this version different?", scene: ingredient
      ? "Overhead still life with only this explicitly supplied ingredient beside the original pack: " + ingredient + ". No additional ingredients."
      : "Show the real finish and a distinguishing detail visible in the reference. Raking side light, tactile surface. Do not infer ingredients from names or fragrance." },
  ];
}

export function angleHeadlines(subject: string, detail: string) {
  const name = subject.trim();
  const routine = /\b(body cream|body lotion)\b/i.test(name) ? "After the shower"
    : /\b(coffee|tea|cold brew)\b/i.test(name) ? "Your morning cup"
    : /\b(bag|backpack)\b/i.test(name) ? "What’s in your bag?"
    : "Where would you use it?";
  return [name, routine, detail.trim() && detail.trim().toLowerCase() !== name.toLowerCase()
    ? detail.trim() : "Take a closer look"];
}

const tokens = (line:string) => new Set(line.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
export function similar(a:string,b:string) {
  const x = tokens(a), y = tokens(b);
  const intersection = [...x].filter(t => y.has(t)).length;
  return intersection > 0 && intersection / (x.size + y.size - intersection) >= 0.8;
}

// Used only for plans saved before shots had their own camera direction.
export function camera(index:number, count:number) {
  if (!index) return "Open already in action. One short lateral slide at product height. Settle with the front label fully readable.";
  if (index === count - 1) return "Return to the same light and surface. Ease back to the complete package and hold steady for the cut to the call to action.";
  return index === 1 ? "Use a locked overhead demonstration. Show real contact, plausible hand anatomy and a complete action. No teleporting, morphing or floating objects."
    : "Cut closer on the visible detail. Keep a single focus plane, follow the physical action and let it settle.";
}
