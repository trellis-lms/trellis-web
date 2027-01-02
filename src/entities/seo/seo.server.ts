import { connection } from "next/server";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import { backendOrigin } from "@/shared/api/backend";
import { seoApi } from "./seo.api";
import { SEO_SERVER_REVALIDATE_SECONDS } from "./seo.constants";
import type { SeoView } from "./seo.types";

/** The saved settings, or undefined when there is nothing to read: the site then shows its built-in metadata. */
export async function readSeoOnServer(): Promise<SeoView | undefined> {
  // A page built ahead has no backend to ask and would keep that answer for good.
  await connection();
  if (mockedDomains().has(MOCK_DOMAIN.SEO) || !backendOrigin()) return undefined;
  try {
    return await seoApi.get(undefined, { next: { revalidate: SEO_SERVER_REVALIDATE_SECONDS } });
  } catch {
    return undefined;
  }
}
