import { overviewRoutes } from "./overview.handlers";
import { authRoutes } from "./auth.handlers";
import { authSettingsRoutes } from "./authSettings.handlers";
import { configRoutes } from "./config.handlers";
import { MOCK_DOMAIN, type MockDomain } from "./domains";
import { identityAdminRoutes } from "./identityAdmin.handlers";
import { maintenanceRoutes } from "./maintenance.handlers";
import { notificationRoutes } from "./notification.handlers";
import { previewRoutes } from "./preview.handlers";
import type { MockRoute } from "./router";
import { videoRoutes } from "./video.handlers";
import { videoLibraryRoutes } from "./videoLibrary.handlers";
import { videoPracticeRoutes } from "./videoPractice.handlers";

/** Mock routes per domain; `NEXT_PUBLIC_MOCK_DOMAINS` picks which groups are installed. */
export const routeGroups: Record<MockDomain, MockRoute[]> = {
  [MOCK_DOMAIN.AUTH]: [...authRoutes, ...authSettingsRoutes],
  [MOCK_DOMAIN.NOTIFICATION]: notificationRoutes,
  [MOCK_DOMAIN.CONFIG]: configRoutes,
  [MOCK_DOMAIN.VIDEO]: [...videoRoutes, ...videoLibraryRoutes, ...videoPracticeRoutes],
  [MOCK_DOMAIN.OVERVIEW]: overviewRoutes,
  [MOCK_DOMAIN.MAINTENANCE]: maintenanceRoutes,
  [MOCK_DOMAIN.IDENTITY_ADMIN]: identityAdminRoutes,
  [MOCK_DOMAIN.PREVIEW]: previewRoutes,
};
