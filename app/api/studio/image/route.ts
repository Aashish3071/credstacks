import { readRegions } from "@/lib/studio/protection";
import { makeSingleImage } from "@/lib/studio/single-image";
import { giveBackOne, newRef, spendOne } from "@/lib/studio/engine";
import { answerError, readPhoto, Shown } from "@/lib/studio/providers";
import { readBrief } from "@/lib/studio/recipes";
import { whoIs } from "@/lib/studio/server";

export const maxDuration = 300;

// One picture, paid from the account's credits. A failed picture is given back.
export async function POST(req: Request) {
  try {
    const { user } = await whoIs(req);
    const form = await req.formData();
    const photo = await readPhoto(form);
    const brief = readBrief(JSON.parse(String(form.get("brief"))));
    if (!brief || brief.kind !== "image") throw new Shown("Some choices are missing. Please check the form.", 400);
    if ((brief.art || brief.complete) && brief.hasPhoto && !photo) throw new Shown("Add the reference photo again.", 400);
    let logo=null;
    if(brief.complete?.logo) {
      const file=form.get("logo");
      if(file instanceof File) {
        const mark=new FormData();
        mark.set("photo",file);
        logo=await readPhoto(mark);
      }
      if(!logo) throw new Shown("Add your logo again.",400);
    }
    let artwork=null;
    if(brief.complete?.edit) {
      const file=form.get("artwork");
      const source=new FormData();
      if(file instanceof File) source.set("photo",file);
      artwork=await readPhoto(source);
      if(!artwork) throw new Shown("Reopen the original artwork before refining.",400);
    }
    const ref = newRef();
    await spendOne(user, "image", ref);
    try {
      let regions = "[]";
      let markRegions="null";
      let check="";
      const made = await makeSingleImage(brief, photo, brief.art && photo ? value=>{
        regions=JSON.stringify(readRegions(value).map(r=>[r.x,r.y,r.w,r.h]));
      } : undefined,logo,artwork,value=>{markRegions=JSON.stringify(value?.map(r=>[r.x,r.y,r.w,r.h])??null);},value=>{check=value;});
      // Preserve the original bytes and send an image type accepted by private storage.
      const contentType=made[0]===0x89 && made[1]===0x50 ? "image/png" : "image/jpeg";
      // Streamed, because Vercel caps ordinary answers at 4.5 MB.
      return new Response(new Blob([new Uint8Array(made)]).stream(), { headers: { "X-Studio-Regions": regions, "X-Studio-Mark-Regions":markRegions, "X-Studio-Check":check, "Content-Type": contentType, "Cache-Control": "no-store" } });
    } catch (err) {
      await giveBackOne(user, ref);
      throw err;
    }
  } catch (err) {
    return answerError(err);
  }
}
