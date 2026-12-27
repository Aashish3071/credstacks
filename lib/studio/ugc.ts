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

// The approved plan for a shot, written for a video or picture model. Everything the person approved goes through here,
// so no kind of shot can swap it for a stock scene.
export function filmLook(shot: { action: string; setting: string; camera?: string; light?: string }) {
  const said = (name: string, text?: string) => text && name + text.replace(/\.*$/, ".");
  return [said("", shot.action), said("Setting: ", shot.setting), said("Camera: ", shot.camera), said("Light: ", shot.light), realLook]
    .filter(Boolean).join(" ");
}
// What makes footage read as filmed by a person instead of generated.
export const realLook = "Real footage filmed on a phone: slight hand movement, natural exposure, true-to-life colour, visible skin pores and fabric texture, everyday imperfections in the room.";

export const presenterMotion = "The person speaks to the camera in sync with the audio, with small natural head movements, blinks and brief glances away. Hands stay out of frame. No added products, text or graphics.";

export type View = "application" | "speaker" | "in-hand" | "product";
export const viewLabels = { application: "Product in use", speaker: "Presenter", "in-hand": "In-hand photo", product: "Original photo" };

// The two middle shots can switch order. Only the speaker needs lip animation.
export function shotViews(firstMiddle: unknown): View[] {
  return firstMiddle === "product" ? ["speaker", "product", "in-hand", "speaker"]
    : ["speaker", "in-hand", "product", "speaker"];
}

export function voiceMatches(line: string, words: { text: string; start: number; end: number }[]) {
  if (!words.length) return true; // Timing metadata is optional. The export still checks the audio.
  const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return words.every((w, i) => Number.isFinite(w.end) && w.start >= 0 && w.end >= w.start &&
    (!i || w.start >= words[i - 1].start)) &&
    normalize(line) === normalize(words.map(w => w.text).join(""));
}

// The checker's own words for a product with nothing printed on it, and for counting hands.
// Added to every review of a presenter picture or clip.
export const reviewBasics = "Also return labelPresent and maxHands. Set labelPresent false ONLY if the product in the first photo has no visible writing or logo at all. Then use empty strings for every transcription and set allTextMatches true only if the product is still plain. If there is writing you cannot read, labelPresent is true and its transcription is an empty string. maxHands is a whole number: the most hands visible at any single moment, counting partly hidden hands and any hand holding the package. Count each hand separately before deciding.";
export const twoHands = "One person only, never more than two hands in frame. When both hands are busy, the product stands on a surface and nobody holds it.";

// One presenter has two hands. A missing or odd count is treated as a failed check.
const handsAddUp = (v: { maxHands?: unknown }) =>
  typeof v.maxHands === "number" && Number.isInteger(v.maxHands) && v.maxHands >= 0 && v.maxHands <= 2;

// The print must read the same as on the original. A plain product passes only when the checker says it has no print
// and found none in the new media either.
function printMatches(v: { labelPresent?: unknown; allTextMatches?: unknown }, reference: unknown, others: unknown[]) {
  if (v.allTextMatches !== true || typeof reference !== "string") return false;
  const text = reference.trim();
  if (!others.every(o => typeof o === "string" && o.trim() === text)) return false;
  return v.labelPresent === false ? text === "" : text.length >= 2;
}

// No partial or uncertain result can authorize replacing the source image.
export function verifiedHold(answer: string) {
  try {
    const v = JSON.parse(answer);
    return v.samePerson === true && v.naturalGrip === true && v.sameProduct === true &&
      v.unobstructed === true && v.noAddedText === true && handsAddUp(v) &&
      printMatches(v, v.original, [v.generated]);
  } catch { return false; }
}

export function voicePresent(samples: Float32Array, rate: number) {
  // Reject empty audio and long internal dropouts without rejecting natural trailing pauses.
  let first = -1, last = -1, active = 0;
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) < 0.005) continue;
    if (first < 0) first = i;
    if (last >= 0 && i - last > 1.5 * rate) return false;
    active++;
    last = i;
  }
  return active > rate * 0.02 && first < rate && last - first > rate * 0.35;
}

export const handlingMotion = [
  "A single continuous vertical take. The adult holds the product throughout.",
  "Keep the front visible, stable and identical to the reference at all times. If it has no printing, keep it plain.",
  twoHands,
  "Preserve the face, anatomy and lighting. No cuts, speaking, added text or subtitles.",
].join(" ");

export function passesMotionReview(answer: string, product: boolean) {
  try {
    const v = JSON.parse(answer);
    if (v.naturalMovement !== true || v.samePerson !== true || v.noAddedText !== true || !handsAddUp(v)) return false;
    if (!product) return v.lipSync === true && v.continuousSpeech === true;
    return v.realInteraction === true && v.sameProduct === true &&
      Array.isArray(v.labels) && v.labels.length === 3 && printMatches(v, v.reference, v.labels);
  } catch { return false; }
}

export function dailyLimit(value?: string) {
  if (!value?.trim()) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

// A use shot needs a visible change, not a camera push over the packaging.
export function demoAction(subject: string, direction: string) {
  return `Show one normal, safe use of the ${subject} with a clear beginning and visible action: ${direction.slice(0, 300)}`;
}

export const demoLabels = ["Introduce in hand", "Show the label", "Demonstrate use", "Close with product"];
export const demoViews = ["speaker", "in-hand", "application", "speaker"] as const;
export const holdPrompt = "Vertical, eye-level phone video keyframe. Same adult, wardrobe and lighting as reference two, holding the exact product from reference one beside their shoulder. Frame chest up, face and whole package visible together in the central two thirds, with space below for captions. Natural fingers around edges, label facing camera. Match every printed letter, shape and colour. No other products, graphics or added text.";
export const demoSpeaker = "Speak in sync with the supplied recording. Keep the whole product beside your face in a natural grip, front facing camera throughout. Keep hands and face in frame. Small natural head movements and blinks. No cuts, new text or changes to packaging. " + twoHands;
export const reviewLabel = "Check naturalMovement, samePerson (for hands-only shots check skin tone, sleeves and setting continuity), noAddedText, realInteraction, sameProduct, allTextMatches, naturalGrip. Transcribe every visible line from the source into reference and from start, middle and end into labels, a three-string array. Reject malformed fingers, altered text, hidden packaging, slideshows and cuts.";

export function demoApproved(answer: string, view: View) {
  if (!passesMotionReview(answer, true)) return false;
  const v = JSON.parse(answer);
  if (view === "application") return v.useCompleted === true && v.naturalHands === true;
  if (v.naturalGrip !== true) return false;
  return view === "speaker" ? passesMotionReview(answer, false) : view === "in-hand";
}
