import type { MetadataRoute } from "next";
import { SEO_CATEGORIES } from "@/lib/seo/categories";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const topics = SEO_CATEGORIES.map((c) => `/${c.slug}`);
  const builtAt = new Date(); // sitemap statis: tanggal build
  return ["/", ...topics, "/room", "/privasi", "/syarat"].map((path) => ({
    url: `${site.url}${path === "/" ? "" : path}`,
    ...(topics.includes(path) && { lastModified: builtAt }),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : topics.includes(path) ? 0.8 : path === "/room" ? 0.6 : 0.3,
  }));
}
