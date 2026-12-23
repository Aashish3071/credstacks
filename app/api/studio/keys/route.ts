import { cookies } from "next/headers";
import { answerError, cookieName, providers, Shown, type ProviderId } from "@/lib/studio/providers";

const ids = Object.keys(providers) as ProviderId[];

export async function GET() {
  const jar = await cookies();
  return Response.json(Object.fromEntries(ids.map((id) => [id, jar.has(cookieName(id))])));
}

// The key goes into a cookie that page scripts can't read. It is never sent back to the page or logged.
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const id = ids.find((i) => i === body?.provider);
    const key = typeof body?.key === "string" ? body.key.trim() : "";
    if (!id || !/^[\x21-\x7e]{8,300}$/.test(key)) throw new Shown("That doesn't look like a complete key.", 400);
    await providers[id].check(key);
    (await cookies()).set(cookieName(id), key, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/studio",
      maxAge: 60 * 60 * 24 * 30,
    });
    return Response.json({ ok: true });
  } catch (err) {
    return answerError(err);
  }
}

export async function DELETE(req: Request) {
  const id = ids.find((i) => i === new URL(req.url).searchParams.get("provider"));
  if (id) (await cookies()).set(cookieName(id), "", { path: "/api/studio", maxAge: 0 });
  return Response.json({ ok: true });
}
