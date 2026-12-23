import { answerError } from "@/lib/studio/providers";
import { backend } from "@/lib/studio/server";

async function handle(req: Request) {
  try {
    return await backend().auth.handler(req);
  } catch (err) {
    return answerError(err);
  }
}
export { handle as GET, handle as POST };
