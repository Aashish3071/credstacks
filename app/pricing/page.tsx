import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Ad Maker Pricing and Free Features | ${site.name}`,
  description: "See what you can create free with your photos and compare planned Starter and Monthly packs for AI images and short videos.",
};

export default function Page() {
  return <Pricing />;
}
