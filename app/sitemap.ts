import { uses } from "@/lib/uses";
import { guides } from "@/lib/guides";
import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/how-it-works", "/pricing", "/hindi-ads", "/about", "/contact", "/privacy", "/terms", "/guides", "/for", ...uses.map(u => "/for/" + u.slug), ...guides.map(g => "/guides/" + g.slug)].map((path) => ({ url: `${site.url}${path}` }));
}
