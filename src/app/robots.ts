import type { MetadataRoute } from "next";
import { readSeoOnServer } from "@/entities/seo/seo.server";
import { publicOrigin } from "@/shared/api/backend";

/** Pages that must stay out of search say so themselves; a crawler has to read them to learn it. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const seo = await readSeoOnServer();
  if (seo?.indexingAllowed === false) return { rules: { userAgent: "*", disallow: "/" } };
  const origin = publicOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: origin ? `${origin}/sitemap.xml` : undefined,
  };
}
