// Every AI model the studio uses, all through Vercel AI Gateway. Change a model here and nowhere else.
// Keep this in step with the costs in credits.ts. Never accept a model name from the browser. No Veo: the owner's choice.
export const models = {
  // Plans the ads, writes the scripts and checks finished pictures and clips. It must accept video.
  vision: "google/gemini-3.8-flash",
  // Pictures and first frames. The owner chose it after comparing four models on 28 December 2026. Every picture of a
  // product is still checked against the real photo, because this model likes to add small touches to labels.
  image: "meta/muse-image-2.0",
  // People talking to the camera. Takes the presenter sheet, the real product photo and our voice line as references.
  presenter: "heygen/heygen-video-1",
  // Shots of the product only. Starts, and can end, on a checked frame.
  product: "minimax/minimax-h3-max",
  voice: "elevenlabs/eleven-v4",
  music: "elevenlabs/music-v2.5",
  words: "openai/whisper-1",
} as const;
export type VideoModel = typeof models.presenter | typeof models.product;
export const isVideoModel = (v: unknown): v is VideoModel => v === models.presenter || v === models.product;

// Both video models make 5 to 15 whole seconds. Shorter shots are cut from the first five.
export const CLIP_SECONDS = { least: 5, most: 15 };
export const clipLength = (seconds: number) => Math.min(CLIP_SECONDS.most, Math.max(CLIP_SECONDS.least, Math.ceil(seconds - 0.01)));
