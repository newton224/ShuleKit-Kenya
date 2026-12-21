import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/dashboard", "/api/", "/cart", "/checkout", "/payment", "/login", "/register", "/reset-password"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
