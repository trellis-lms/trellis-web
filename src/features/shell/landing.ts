import { MOCK_DOMAIN, mockedDomains } from "@/mocks/domains";
import { landingFor } from "@/shared/navigation/appAreas.utils";

/** The first open entry of the first area these permissions may enter. */
export function landingForPermissions(permissions: readonly string[]): string {
  return landingFor({
    can: (permission) => permissions.includes(permission),
    isFixtureMode: mockedDomains().has(MOCK_DOMAIN.AUTH),
  });
}
