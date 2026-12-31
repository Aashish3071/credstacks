import sharp from "sharp";
import { findFault, fixes } from "./planner";
import { image, Shown, think, type Photo } from "./providers";
import { writePrompt, type Brief } from "./recipes";

async function preview(bytes: ArrayBuffer | Uint8Array): Promise<Photo> {
  const small = await sharp(bytes).rotate().resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg().toBuffer();
  return { type: "image/jpeg", bytes: new Uint8Array(small).buffer };
}

// One picture, compared with the person's photo. A picture that changed the product is made once more, at our cost.
export async function makeSingleImage(brief: Brief, photo: Photo | null, locate?: (regions:unknown)=>void, logo?:Photo|null, artwork?:Photo|null): Promise<Uint8Array> {
  const prompt = writePrompt({ ...brief, hasPhoto: !!photo });
  const signal = AbortSignal.timeout(205_000);
  if(brief.complete) {
    // One direct model call. Finished artwork intentionally contains lettering.
    const refs:Photo[]=[];
    if(photo) refs.push(photo);
    if(logo) refs.push(logo);
    if(brief.complete.edit) {
      if(!artwork) throw new Shown("The original artwork is missing.",400);
      refs.push(artwork);
    }
    const size=brief.complete.size;
    return image(prompt,refs,signal,size==="4:5"?"1024x1280":size==="9:16"?"864x1536":"1024x1024");
  }
  if (!photo) return image(prompt, [], signal);
  const original = await preview(photo.bytes);
  let request = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    const made = await image(request, [photo], signal);
    const check = await findFault(original, await preview(made), think, locate);
    if (check === "passed") return made;
    if (check === "unchecked") break;
    request = prompt + " " + fixes[check];
  }
  throw new Shown("We couldn’t verify the product details. Your credit has been returned.");
}
