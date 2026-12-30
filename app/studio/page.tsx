import type { Metadata, Viewport } from "next";
import { Studio } from "@/components/studio/Studio";
import { mailOn } from "@/lib/studio/mail";
import { accountsOn } from "@/lib/studio/server";
import "./studio.css";
import "./composer.css";
import "./ugc.css";

// Checked on each visit, so accounts switch on without a new build.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Credstacks studio",
  description: "Make, edit and manage your ads.",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#f4f4f6" };

export default function Page() {
  return <Studio accounts={accountsOn()} mail={mailOn()} />;
}
