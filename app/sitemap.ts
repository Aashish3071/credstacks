import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing", "/signup", "/login", "/privacy"].map((path) => ({ url: `${site.url}${path}` }));
}
