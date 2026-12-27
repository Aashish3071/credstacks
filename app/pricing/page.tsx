import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Ad Maker Pricing and Free Features | ${site.name}`,
  description: "One credit makes one AI image or one second of finished video. See how many image ads, product videos and UGC videos each plan makes.",
};

export default function Page() {
  return <Pricing />;
}
