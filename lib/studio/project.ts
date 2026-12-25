import type { Pack } from "./recipes";
import type { Concept } from "./story";

export type Project = {
  id: string;
  pack: Pack;
  messages: string[];
  concepts: Concept[];
  selected: number;
  updated: number;
  item?: string;
};

export function estimate(concept: Concept, balance: number) {
  const credits = concept.demo ? concept.shots.length : concept.shots.filter(s => s.view !== "product").length;
  const seconds = 3 + concept.shots.reduce((total, s) => total + s.seconds, 0);
  return { credits, seconds, missing: Math.max(0, credits - Math.max(0, balance)) };
}

export function direction(messages: string[], previous?: Concept) {
  return [
    messages[0],
    previous && "Revise this idea: " + previous.title + " — " + previous.plot,
    ...messages.slice(1).slice(-3),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(-2400);
}
