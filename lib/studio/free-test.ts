// Isolated, provider-free planning fixture. No model API, account credits, or remote storage.
export type AdFormat = "static" | "video" | "ugc";
export const SHOT_LENGTH = 9;
export const END_LENGTH = 3;
export type TestShot = { seconds?: number; direction: string; caption: string; spoken: boolean };
export type TestPlan = { title: string; shots: TestShot[] };

export function testPlans(product: string, detail: string, cta: string, format: AdFormat): TestPlan[] {
  const name = product.trim() || "Your product";
  const fact = detail.trim() || name;
  const directions = format === "ugc"
    ? [
      ["Creator introduction", "Adult presenter holds the actual product up to a phone camera and introduces it.", "Same presenter turns the product and explains the supplied detail.", "Same presenter demonstrates the product and invites the viewer to act."],
      ["Show and tell", "Same adult presenter opens with a close view of the actual product, then faces the camera.", "Presenter points out the supplied detail while keeping the product label visible.", "Presenter holds the product beside their face and gives the call to action."],
      ["Hands-on demo", "Frame the presenter chest up, holding the full product beside their face, front label legible. No zoom.", "Show the same hands using the product in one continuous action. Keep the packaging nearby. For body cream, spread a small dab in circles on the back of the hand. Never substitute a still.", "Return to the same presenter, voice and room. Hold the product throughout the closing line."],
    ]
    : [
      ["Product spotlight", "Open on the actual product in its real setting.", "Show the supplied detail in a product close-up.", "Return to the entire product with room for the call to action."],
      ["Product in use", "Show the actual product before use.", "Demonstrate how it is handled without suggesting unverified results.", "Show the actual product and call to action."],
      ["Detail-led ad", "Start with the product label facing the camera.", "Show the supplied detail and packaging clearly.", "End on a clean view of the actual product."],
    ];
  return directions.map(([title, ...actions]) => {
    const hands = format === "ugc" && title === "Hands-on demo";
    return { title, shots: actions.map((direction, i) => ({
      direction, caption: [name, fact, cta.trim() || "Shop now"][i],
      spoken: format === "ugc" && !(hands && i === 1),
      seconds: hands ? [15, 6, 15][i] : SHOT_LENGTH,
    })) };
  });
}

export function shotBrief(plan: TestPlan, product: string, detail: string, index: number) {
  const shot = plan.shots[index];
  return [
    `Create one vertical 9:16 advertising clip, at least ${shot.seconds ?? SHOT_LENGTH} seconds, for ${product}. Use the attached original product picture. Show the same shape, colours, packaging and readable label; do not invent text or product claims.`,
    shot.direction,
    plan.title === "Hands-on demo" && index === 0
      ? "Speak naturally for 15 seconds. Introduce the product, show the actual pack and lead into the demonstration. Use only the supplied details. No fictional testimonial." :
    plan.title === "Hands-on demo" && index === 2
      ? "Use the first six seconds to describe the demonstration in voiceover, then speak the invitation to camera. Match the opening presenter and voice exactly. Use only supplied facts. Keep the product in view. No customer claims." :
    shot.spoken ? `Presenter says exactly: "${shot.caption}". Natural voice, no fictional testimonial. Use the same invented adult and voice as other shots; use the previous shot as reference when available.` : "No speech required. Keep product visible.",
    plan.title === "Hands-on demo" && index === 2 ? `Close with "${shot.caption}".` : "",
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
