import sharp from "sharp";
import { findFault, fixes } from "./planner";
import { openRouterVision, providers, Shown, type Photo, type ProviderId } from "./providers";
import { writePrompt, type Brief } from "./recipes";
import { imageRoute } from "./routing";

async function preview(bytes: ArrayBuffer): Promise<Photo> {
  const image = await sharp(Buffer.from(bytes)).rotate().resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg().toBuffer();
  return { type: "image/jpeg", bytes: new Uint8Array(image).buffer };
}

// Never spend an extra customer credit for the one permitted quality correction.
export async function makeSingleImage(id: ProviderId, key: string, brief: Brief, photo: Photo | null) {
  const prompt = writePrompt({ ...brief, hasPhoto: !!photo });
  const token = process.env.OPENROUTER_API_KEY?.trim();
  if (id !== "fal" || !photo || !token) return providers[id].image(key, prompt, photo);
  const original = await preview(photo.bytes);
  const route = imageRoute(brief.subject, brief.scene, brief.scene === "inuse");
  const signal = AbortSignal.timeout(205_000);
  let request = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await providers.fal.image(key, request, photo, signal, attempt ? "nano" : route);
    if (result instanceof Response && !result.ok) throw new Shown("Image download failed.");
    const bytes = result instanceof Response ? new Uint8Array(await result.arrayBuffer()) : result;
    const check = await findFault(original, await preview(bytes.buffer), (rules, ask, photos) => openRouterVision(token, rules, ask, photos));
    if (check === "passed") return bytes;
    if (check === "unchecked") break;
    request = prompt + " " + fixes[check];
  }
  throw new Shown("We couldn’t verify the product details. Your image credit has been returned.");
}
