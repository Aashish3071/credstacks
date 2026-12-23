import { NextResponse } from "next/server";
import { db } from "@/lib/db";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  // Hidden field that people never see. Bots fill it in, so accept and drop.
  if (body?.company) return NextResponse.json({ ok: true });

  if (!EMAIL.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Please check the email address." }, { status: 400 });
  }

  const pool = db();
  if (!pool) {
    return NextResponse.json({ error: "Sign-ups aren't open yet. Please check back soon." }, { status: 503 });
  }

  try {
    await pool.query("insert into early_access (email) values ($1) on conflict do nothing", [email]);
  } catch (err) {
    console.error("early-access save failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "We couldn't save that. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
