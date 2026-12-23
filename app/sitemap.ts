import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { uses } from "@/lib/uses";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/how-it-works", "/for", ...uses.map((u) => `/for/${u.slug}`), "/pricing", "/signup", "/login", "/privacy"].map((path) => ({ url: `${site.url}${path}` }));
}
