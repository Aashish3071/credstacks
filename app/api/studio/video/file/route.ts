import { answerError, pick } from "@/lib/studio/providers";

export const maxDuration = 300;

export async function GET(req: Request) {
  try {
    const query = new URL(req.url).searchParams;
    const { provider, key } = await pick(query.get("provider"));
    const file = await provider.videoFile(key, query.get("job") ?? "");
    return new Response(file.body, { headers: { "Content-Type": "video/mp4", "Cache-Control": "no-store" } });
  } catch (err) {
    return answerError(err);
  }
}
