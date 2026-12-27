import { clipLength, models } from "./routing";

// What an ad costs a customer, in credits. This is the only place to change it.
// One picture is one credit. A video is half a credit a second, end card included, rounded down for the whole video:
// 7 for 15 seconds and 15 for 30.
export const IMAGE_CREDITS = 1;
export const CREDITS_PER_SECOND = 0.5;
const forSeconds = (seconds: number) => Math.floor(seconds * CREDITS_PER_SECOND);
export const END_CARD_SECONDS = 3;
// A single clip made from one photo.
export const SINGLE_CLIP_SECONDS = 6;
export const SINGLE_CLIP_CREDITS = forSeconds(SINGLE_CLIP_SECONDS);

type Lasting = { seconds: number }[];
// Each filmed shot is paid for by itself, so a failed one can be given back alone. The end card goes with the last shot.
// Rounding runs across the video, so the shots always add up to its price.
const creditsUpTo = (shots: Lasting, n: number) =>
  forSeconds(shots.slice(0, n + 1).reduce((sum, s) => sum + s.seconds, 0) + (n === shots.length - 1 ? END_CARD_SECONDS : 0));
export const shotCredits = (shots: Lasting, n: number) => (shots[n] ? creditsUpTo(shots, n) - (n ? creditsUpTo(shots, n - 1) : 0) : 0);
export const videoCredits = (shots: Lasting) => shots.reduce((sum, _, n) => sum + shotCredits(shots, n), 0);
export const videoSeconds = (shots: Lasting) => shots.reduce((sum, s) => sum + s.seconds, END_CARD_SECONDS);

// ---- What it costs us, in US dollars at Vercel AI Gateway's prices of 27 December 2026.
// Used by the price check in credits.test.ts and the table in docs/pricing.md. Update it when a model or price changes.
export const cost = {
  // Per second of clip at 768p.
  video: { [models.presenter]: 0.05, [models.product]: 0.08 },
  // One picture. It was billed at $0.01 in the test of 28 December, made from words only. This leaves room for reference photos.
  image: 0.02,
  // One check of a picture or a clip, and one round of three ideas.
  check: 0.01,
  plan: 0.03,
  // Per spoken line, about 100 characters, with its word timings.
  line: 0.01,
  musicSecond: 0.0025,
} as const;
// Pictures and clips that fail our checks are made again or refunded, and we still pay for them.
export const FAILED_SHARE = 0.25;

const clips = (shots: Lasting, model: keyof typeof cost.video) => shots.reduce((sum, s) => sum + clipLength(s.seconds) * cost.video[model], 0);

export const staticCost = () => cost.image + cost.check + cost.plan / 3;
export function productCost(shots: Lasting) {
  return cost.plan + shots.length * (cost.image + cost.check + cost.line) + videoSeconds(shots) * cost.musicSecond + clips(shots, models.product);
}
// UGC: the presenter, their reference sheet, the held product and the demonstration frame are four pictures.
export function ugcCost(shots: Lasting) {
  const talking = shots.filter((_, n) => n !== 2);
  return cost.plan + 4 * cost.image + 2 * cost.check + shots.length * (cost.line + cost.check) +
    videoSeconds(shots) * cost.musicSecond + clips(talking, models.presenter) + clips(shots.slice(2, 3), models.product);
}
export const withFailures = (usd: number) => usd * (1 + FAILED_SHARE);

// ---- What a credit sells for, for the plans below.
export const RUPEES_PER_DOLLAR = 92.42;
// GST is inside the shown price and is not ours. Card and UPI fees are about 2% plus 18% GST on the fee.
export const GST = 0.18;
export const PAYMENT_FEE = 0.0236;
// What we keep from a price shown with GST, in dollars.
export const keptFrom = (rupees: number) => (rupees / (1 + GST) - rupees * PAYMENT_FEE) / RUPEES_PER_DOLLAR;

// Plans cap what an account can make: a fixed number of credits each month. Prices include GST.
// Recharge packs add credits when a plan runs out. They cost a little more per credit than any plan.
// tests/credits.test.ts fails if any plan or pack could sell credits below what they cost us.
// ugc: false marks a plan that makes image ads and product videos only. The studio has to refuse UGC for it once accounts have plans.
export type Plan = { id: string; name: string; rupees: number; credits: number; ugc?: false };
export const plans: Plan[] = [
  { id: "starter", name: "Starter", rupees: 399, credits: 10, ugc: false },
  { id: "growth", name: "Growth", rupees: 999, credits: 30 },
  { id: "pro", name: "Pro", rupees: 2499, credits: 76 },
  { id: "agency", name: "Agency", rupees: 5999, credits: 185 },
];
export const recharges: Plan[] = [
  { id: "recharge-10", name: "10 credits", rupees: 499, credits: 10 },
  { id: "recharge-20", name: "20 credits", rupees: 999, credits: 20 },
  { id: "recharge-55", name: "55 credits", rupees: 2499, credits: 55 },
];
// What a number of credits buys, for the pricing and plan pages.
export const UGC_CREDITS = forSeconds(30);
export const PRODUCT_VIDEO_CREDITS = forSeconds(15);
export const CREDIT_MEANING = `1 credit = 1 image. A 15-second product video uses ${PRODUCT_VIDEO_CREDITS} credits and a 30-second UGC video uses ${UGC_CREDITS}.`;
export const buys = (credits: number) => ({
  images: Math.floor(credits / IMAGE_CREDITS), productVideos: Math.floor(credits / PRODUCT_VIDEO_CREDITS), ugc: Math.floor(credits / UGC_CREDITS),
});
export const prices = [
  { what: "AI image ad", credits: IMAGE_CREDITS },
  { what: "Product video, 15 seconds", credits: PRODUCT_VIDEO_CREDITS },
  { what: "Product video, 30 seconds", credits: forSeconds(30) },
  { what: "UGC video with a presenter, 30 seconds", credits: UGC_CREDITS },
];
export const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");
