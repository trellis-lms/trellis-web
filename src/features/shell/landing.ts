import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import type { AreaSwitch } from "@/shared/lib/featureFlags";
import { landingFor } from "@/shared/navigation/appAreas.utils";

/** The first open entry of the first area these permissions may enter. */
export function landingForPermissions(
  permissions: readonly string[],
  closed: ReadonlySet<AreaSwitch>,
): string {
  return landingFor({
    closed,
    can: (permission) => permissions.includes(permission),
    isFixtureMode: mockedDomains().has(MOCK_DOMAIN.AUTH),
  });
}
