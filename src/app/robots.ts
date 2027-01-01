import type { MetadataRoute } from "next";
import { publicOrigin } from "@/shared/api/backend";

/** Pages that must stay out of search say so themselves; a crawler has to read them to learn it. */
export default function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: origin ? `${origin}/sitemap.xml` : undefined,
  };
}
