import type { Metadata } from "next";
import { AccountPage } from "@/components/AccountPage";
import { site } from "@/lib/site";

// Checked on each visit, so people who are signed in go straight to the studio.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: `Sign up | ${site.name}`,
  description: "Create a Credstacks account and make your first ad.",
};

export default function Page() {
  return <AccountPage isNew />;
}
