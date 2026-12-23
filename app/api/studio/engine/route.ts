import { after } from "next/server";
import { isEngine, keepWorking } from "@/lib/studio/engine";
import { accountsOn } from "@/lib/studio/server";

export const maxDuration = 300;

// The engine calls this itself to carry on in a fresh request. Nobody else has the pass it checks.
export async function POST(req: Request) {
  if (!accountsOn() || !isEngine(req)) return new Response(null, { status: 404 });
  after(() => keepWorking({ user: "", keys: {} }));
  return Response.json({ ok: true });
}
