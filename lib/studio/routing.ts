// Server-side capability rules. Never accept an endpoint or model name from the client.
export const visionModel = "google/gemini-3.1-flash-lite";
export const videoModels = {
  h3: "minimax/h3-max/image-to-video",
  longcat: "fal-ai/longcat-video/distilled/image-to-video/720p",
  avatar: "fal-ai/kling-video/ai-avatar/v2/standard",
} as const;
export type VideoRoute = keyof typeof videoModels;
export type ImageRoute = "flux" | "nano";

// Positive selection for uncomplicated work. Ambiguous movement stays on H3.
const sensitive = /\b(?:logo\w*|label\w*|brand\w*|packag\w*|bottles?|cans?|cosmetics?|skincare|perfume|watches|watch|jewell?ery|cars?|vehicles?|motors?|suv|electronics?|phones?|people|person|faces?|models?|hands?|men|women|woman|man|children|child|human|presenter|wearing|holding|picks?|pickup|pour\w*|open\w*|drink\w*|walk\w*|spin\w*|rotat\w*|turn\w*|orbit\w*|explod\w*)\b/i;
export function imageRoute(subject: string, scene: string, repair = false): ImageRoute {
  if (repair || sensitive.test(subject + " " + scene) || !subject.trim()) return "nano";
  return "flux";
}
export function videoRoute(subject: string, action: string, presenter = false, speech = false, final = false): VideoRoute {
  if (final) return "h3";
  if (speech) return presenter ? "avatar" : "h3";
  if (presenter || sensitive.test(subject + " " + action)) return "h3";
  return /\b(?:zoom|glide|pan|push|tilt|dolly|pull|slide|track|drift|pushes|pans|zooms|glides|pulls|slides|tilts|tracks|drifts)\b/i.test(action) ? "longcat" : "h3";
}
