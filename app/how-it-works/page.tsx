import type { Metadata } from "next";
import { HowItWorks } from "@/components/HowItWorks";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `How it works | ${site.name}`,
  description: "How Credstacks turns a photo of your product, shop or service into story, feed and square ads in your brand's colours, with tips for taking a good photo.",
};

export default function Page() {
  return <HowItWorks />;
}
