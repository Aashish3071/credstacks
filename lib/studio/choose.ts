// Picks which designs suit an ad: by its purpose, what the person typed, and how the photo looks.
import type { Layout } from "./doc";
import type { Look } from "./look";
import type { GoalId } from "./recipes";

// The designs for each purpose, best first.
const byGoal: Record<GoalId, Layout[]> = {
  intro: ["poster", "panel", "overlay", "frame", "split", "card", "minimal"],
  offer: ["offer", "overlay", "frame", "panel", "card", "split", "poster"],
  new: ["split", "overlay", "frame", "panel", "poster", "card", "minimal"],
  festive: ["poster", "card", "offer", "overlay", "frame", "panel", "split"],
  visit: ["panel", "frame", "card", "overlay", "split", "poster", "minimal"],
};

export type Facts = { price: boolean; badge: boolean };

export function chooseLayouts(goal: GoalId, facts: Facts, look: Look | null, count: number): Layout[] {
  const list = byGoal[goal].filter((l) => {
    // A big offer needs an offer or a price to show.
    if (l === "offer") return facts.badge || facts.price;
    // Words straight on a busy photo are hard to read.
    if (look && look.busy > 0.55 && (l === "overlay" || l === "minimal")) return false;
    return true;
  });
  const out = list.filter((l) => {
    if (!look) return true;
    const { focus: f } = look;
    // A big subject, or one low in the photo, ends up under words laid over the photo.
    if ((l === "overlay" || l === "minimal" || l === "card") && (f.w * f.h > 2400 || f.y + f.h / 2 > 55)) return false;
    // A wide subject fills a side-by-side half badly.
    if (l === "split" && f.w > 70) return false;
    return true;
  });
  // Never fewer than asked for: the safest designs fill any gap.
  for (const l of ["frame", "panel", "poster", "split"] as Layout[]) if (out.length < count && !out.includes(l)) out.push(l);
  return out.slice(0, count);
}
