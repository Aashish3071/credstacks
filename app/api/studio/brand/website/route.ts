import { whoIs } from "@/lib/studio/server";
import { readWebsite } from "@/lib/studio/website";
import { answerError } from "@/lib/studio/providers";

export async function POST(request: Request) {
  try {
    await whoIs(request);
  } catch (error) {
    return answerError(error);
  }
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json")) throw Error();
    const { url, product } = await request.json();
    if (typeof url !== "string" || !url.trim() || url.length > 500) throw Error();
    return Response.json(await readWebsite(url, product === true));
  } catch {
    return Response.json({ error: "Could not read a public HTTPS website." }, { status: 400 });
  }
}
