import sharp from "sharp";
import { LOGO_REGION_RULES, readLogoRegions, type Area } from "./logo-space";
import { adFixes, findAdFault, findFault, fixes, type Check } from "./planner";
import { image, Shown, think, type Photo } from "./providers";
import { writePrompt, type Brief } from "./recipes";

async function preview(bytes: ArrayBuffer | Uint8Array): Promise<Photo> {
  const small = await sharp(bytes).rotate().resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg().toBuffer();
  return { type: "image/jpeg", bytes: new Uint8Array(small).buffer };
}

// One picture, compared with the person's photo. A picture that changed the product is made once more, at our cost.
export async function makeSingleImage(brief: Brief, photo: Photo | null, locate?: (regions:unknown)=>void, logo?:Photo|null, artwork?:Photo|null, markLocate?: (regions:Area[]|null)=>void, checked?: (check:Check)=>void): Promise<Uint8Array> {
  const prompt = writePrompt({ ...brief, hasPhoto: !!photo });
  const signal = AbortSignal.timeout(205_000);
  if(brief.complete) {
    // Finished artwork intentionally contains lettering, so only the product is compared with its photo.
    const refs:Photo[]=[];
    if(photo) refs.push(photo);
    if(logo) refs.push(logo);
    if(brief.complete.edit) {
      if(!artwork) throw new Shown("The original artwork is missing.",400);
      refs.push(artwork);
    }
    const {size,adaptation}=brief.complete;
    // 1712:896 is within 0.01% of Google's 1200:628. Remove only the
    // fractional overscan, never stretch the artwork or add margins.
    const draw=async(request:string)=>{
      const output=await image(request,refs,signal,size==="1.91:1"?"1712x896":size==="4:5"?"1024x1280":size==="9:16"?"864x1536":"1024x1024");
      let finished=output;
      if(adaptation || size==="1.91:1") {
      const [w,h]=size==="1.91:1"?[1200,628]:size==="9:16"?[1080,1920]:size==="4:5"?[1080,1350]:[1080,1080];
      const img=sharp(output);
      const meta=await img.metadata();
      if(!meta.width || !meta.height || Math.abs(meta.width*h/(meta.height*w)-1)>.015)
        throw new Shown("The model returned the wrong shape. Your image credit was returned.");
      finished=await img.resize(w,h,{fit:"cover"}).jpeg({quality:96,chromaSubsampling:"4:4:4"}).toBuffer();
      }
      return finished;
    };
    const place=async(small:Photo)=>{
      if(!brief.complete?.exactLogo || !markLocate) return;
      try { markLocate(readLogoRegions(JSON.parse(await think(LOGO_REGION_RULES,"Locate protected content in this finished ad.",[small])).regions)); }
      catch { markLocate(null); }
    };
    const original=photo && await preview(photo.bytes);
    const asked=[brief.complete.intent.style,brief.complete.edit].filter(Boolean).join("\nLatest change: ");
    let request=prompt;
    for(let attempt=0;attempt<2;attempt++) {
      const finished=await draw(request);
      const small=await preview(finished);
      const [check]=await Promise.all([original ? findAdFault(original,small,asked,think) : null,place(small)]);
      // A check that couldn't decide doesn't hold back a finished ad. The person is asked to look instead.
      if(!check || check==="passed" || check==="unchecked") {
        if(check) checked?.(check);
        return finished;
      }
      request=prompt+" "+adFixes[check];
    }
    throw new Shown("The product didn’t match your photo after two tries. Your credit has been returned.");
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
