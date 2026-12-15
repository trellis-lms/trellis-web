import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";

/**
 * The overview only has data while its mock domain is on; until the backend fields exist (O2) every
 * entry point to `/home` asks here so a real-backend session keeps its previous landing page.
 */
export function isOverviewAvailable(): boolean {
  const domains = mockedDomains();
  return domains.has(MOCK_DOMAIN.OVERVIEW) && domains.has(MOCK_DOMAIN.AUTH);
}
