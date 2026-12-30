import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `AI Ad Maker Pricing and Credits | ${site.name}`,
  description: "One credit makes one image, and videos use a few more. See how many image ads, product videos and UGC videos each plan makes.",
};

export default function Page() {
  return <Pricing />;
}
