import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/how-it-works", "/pricing", "/signup", "/login", "/privacy"].map((path) => ({ url: `${site.url}${path}` }));
}
