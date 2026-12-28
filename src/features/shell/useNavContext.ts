"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { useCan } from "@/entities/auth/auth.queries";
import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import type { NavContext } from "@/shared/navigation/appAreas.utils";

/** What the registry needs to decide the entries: permissions, mock mode and server switches. */
export function useNavContext(): NavContext {
  const { can } = useCan();
  const { closed } = useAreaSwitches();
  return { can, closed, isFixtureMode: mockedDomains().has(MOCK_DOMAIN.AUTH) };
}
