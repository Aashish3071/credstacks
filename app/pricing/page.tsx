import type { Metadata } from "next";
import { Pricing } from "@/components/Pricing";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Pricing | ${site.name}`,
  description: "Packs of image and video ads in rupees, with GST included. Compare the Starter and Monthly packs.",
};

export default function Page() {
  return <Pricing />;
}
