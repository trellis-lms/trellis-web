"use client";

import { useCan } from "@/entities/auth/auth.queries";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import type { NavContext } from "@/shared/navigation/appAreas.utils";

/** What the registry needs to decide the entries: the user's permissions and the mock mode. */
export function useNavContext(): NavContext {
  const { can } = useCan();
  return { can, isFixtureMode: mockedDomains().has(MOCK_DOMAIN.AUTH) };
}
