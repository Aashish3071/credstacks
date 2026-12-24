import type { Metadata } from "next";
import { headers } from "next/headers";
import { accountsOn, backend } from "@/lib/studio/server";
import { FreeTest } from "./FreeTest";
import "./test.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Free ad testing · Credstacks", robots: { index: false } };

export default async function Page() {
  const accounts = accountsOn();
  const session = accounts ? await backend().auth.api.getSession({ headers: await headers() }) : null;
  if (accounts && !session) return <main className="ft"><h1>Free ad testing</h1><p>Sign in to keep your test draft separate from other accounts on this browser.</p><a href="/studio">Sign in to Studio →</a></main>;
  return <FreeTest account={session?.user.id ?? "local"} />;
}
