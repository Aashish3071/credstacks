// Isolated, provider-free planning fixture. No model API, account credits, or remote storage.
export type AdFormat = "static" | "video" | "ugc";
export const SHOT_LENGTH = 9;
export const END_LENGTH = 3;
export type TestShot = { direction: string; caption: string; spoken: boolean };
export type TestPlan = { title: string; shots: TestShot[] };

export function testPlans(product: string, detail: string, cta: string, format: AdFormat): TestPlan[] {
  const name = product.trim() || "Your product";
  const fact = detail.trim() || name;
  const directions = format === "ugc"
    ? [
      ["Creator introduction", "Adult presenter holds the actual product up to a phone camera and introduces it.", "Same presenter turns the product and explains the supplied detail.", "Same presenter demonstrates the product and invites the viewer to act."],
      ["Show and tell", "Same adult presenter opens with a close view of the actual product, then faces the camera.", "Presenter points out the supplied detail while keeping the product label visible.", "Presenter holds the product beside their face and gives the call to action."],
      ["Product walkthrough", "Adult presenter introduces the product at a natural counter.", "Same presenter shows how the product is handled, without claiming a personal result.", "Same presenter ends facing the camera with the actual product and call to action."],
    ]
    : [
      ["Product spotlight", "Open on the actual product in its real setting.", "Show the supplied detail in a product close-up.", "Return to the entire product with room for the call to action."],
      ["Product in use", "Show the actual product before use.", "Demonstrate how it is handled without suggesting unverified results.", "Show the actual product and call to action."],
      ["Detail-led ad", "Start with the product label facing the camera.", "Show the supplied detail and packaging clearly.", "End on a clean view of the actual product."],
    ];
  return directions.map(([title, ...actions]) => ({
    title, shots: actions.map((direction, i) => ({ direction, caption: [name, fact, cta.trim() || "Shop now"][i], spoken: format === "ugc" })),
  }));
}

export function shotBrief(plan: TestPlan, product: string, detail: string, index: number) {
  const shot = plan.shots[index];
  return [
    `Create one vertical 9:16 advertising clip, at least ${SHOT_LENGTH} seconds, for ${product}. Use the attached original product picture. Show the same shape, colours, packaging and readable label; do not invent text or product claims.`,
    shot.direction,
    shot.spoken ? `Presenter says exactly: "${shot.caption}". Natural voice, no fictional testimonial. Use the same invented adult and voice as other shots; use the previous shot as reference when available.` : "No speech required. Keep product visible.",
    detail.trim() ? `Only supplied product fact: ${detail.trim()}.` : "No additional claims.",
    "No added captions, logos, soundtracks or watermarks. Deliver a standalone video file.",
  ].join("\n");
}

export const testEstimate = (format: AdFormat) => ({
  providerDollars: 0,
  studioCredits: 0,
  shots: format === "static" ? 0 : 3,
  seconds: format === "static" ? 0 : 3 * SHOT_LENGTH + END_LENGTH,
});
