import { NextResponse } from "next/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  // Hidden field that people never see. Bots fill it in, so accept and drop.
  if (body?.company) return NextResponse.json({ ok: true });

  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please check the email address." }, { status: 400 });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Sign-ups aren't open yet. Please check back soon." }, { status: 503 });
  }

  try {
    const res = await fetch(`${url}/rest/v1/early_access?on_conflict=email`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
  } catch (err) {
    console.error("early-access save failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "We couldn't save that. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
