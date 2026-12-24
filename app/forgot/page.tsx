import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page as Ground } from "@/components/Chrome";
import { ForgotForm } from "@/components/ResetForms";
import { site } from "@/lib/site";
import { mailOn } from "@/lib/studio/mail";
import { accountsOn } from "@/lib/studio/server";

// Checked on each visit, so it switches on with the email settings.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { robots: { index: false }, title: `Reset your password | ${site.name}` };

export default function Page() {
  if (!accountsOn() || !mailOn()) notFound();
  return <Ground><main className="enter in"><ForgotForm /></main></Ground>;
}
