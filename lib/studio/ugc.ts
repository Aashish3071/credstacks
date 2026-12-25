// Reserve the last three seconds for the original product and CTA.
export const ugcSlots = [7, 7, 7, 6] as const;

export function fitSpeech(lengths: number[]) {
  if (lengths.length !== ugcSlots.length || lengths.some(n => !Number.isFinite(n) || n <= 0))
    throw Error("Missing voice timing.");
  // Keep a small margin for MP3 padding. Allocate spare frames evenly across cuts.
  const frames = lengths.map(n => Math.ceil((n + 0.1) * 30));
  const spare = 27 * 30 - frames.reduce((sum, n) => sum + n, 0);
  if (spare < 0) throw Error("The script exceeds 27 seconds. Shorten the spoken lines.");
  return frames.map((n, i) => (n + Math.floor(spare / 4) + Number(i < spare % 4)) / 30);
}

export const presenterMotion = "Speak directly to the camera in sync with the audio. Natural head movement and eye contact. Keep the background plain and hands out of frame. No products, packaging, text, captions or graphics.";
