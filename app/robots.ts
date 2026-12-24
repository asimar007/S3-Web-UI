import { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/login",
        "/signup",
        "/forgot-password",
        "/sso-callback",
        "/dashboard",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
