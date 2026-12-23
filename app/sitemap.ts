import { guides } from "@/lib/guides";
import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/how-it-works", "/pricing", "/privacy", "/guides", ...guides.map(g => "/guides/" + g.slug)].map((path) => ({ url: `${site.url}${path}` }));
}
