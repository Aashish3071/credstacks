import type { Metadata } from "next";
import { HowItWorks } from "@/components/HowItWorks";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `How it works | ${site.name}`,
  description: "Add your business once, choose what to promote, get ads in every size, and edit any of them with a click.",
};

export default function Page() {
  return <HowItWorks />;
}
