import { videoCredits, videoSeconds } from "./credits";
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
  mode?: "auto"|"custom";
  stage?: "concept"|"creator"|"board"|"review";
  prompt?: string;
  facts?: string;
  reuseStyle?: boolean;
};

export function estimate(concept: Concept, balance: number) {
  const credits = videoCredits(concept.shots, !!concept.presenter);
  const seconds = videoSeconds(concept.shots);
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
