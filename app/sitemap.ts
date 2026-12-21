import type { MetadataRoute } from "next";
import { getPublishedSlugs } from "@/lib/resources";
import { siteConfig } from "@/lib/site";

export const revalidate = 3600;

const staticRoutes = ["", "/resources", "/categories", "/grades", "/subjects", "/about", "/contact", "/faq", "/contribute", "/privacy", "/terms", "/refund-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const resources = await getPublishedSlugs();

  return [
    ...staticRoutes.map((path) => ({
      url: `${siteConfig.url}${path}`,
      lastModified: now,
      changeFrequency: path === "" || path === "/resources" ? ("daily" as const) : ("monthly" as const),
      priority: path === "" ? 1 : path === "/resources" ? 0.9 : 0.6,
    })),
    ...resources.map((r) => ({
      url: `${siteConfig.url}/resources/${r.slug}`,
      lastModified: new Date(r.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
