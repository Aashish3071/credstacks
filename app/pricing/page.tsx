import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Pricing | ${site.name}`,
  description: "Explore free photo tools, AI generation costs and planned Starter and Monthly packs.",
};

export default function Page() {
  return <Pricing />;
}
