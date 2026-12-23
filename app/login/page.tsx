import type { Metadata } from "next";
import { AccountPage } from "@/components/AccountPage";
import { site } from "@/lib/site";

// Checked on each visit, so people who are signed in go straight to the studio.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: `Log in | ${site.name}`,
  description: "Log in to your Credstacks studio.",
};

export default function Page() {
  return <AccountPage />;
}
