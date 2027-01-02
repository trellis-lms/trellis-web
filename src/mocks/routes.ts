import { auditRoutes } from "./audit.handlers";
import { authRoutes } from "./auth.handlers";
import { authSettingsRoutes } from "./authSettings.handlers";
import { captionSourceRoutes } from "./captionSources.handlers";
import { translationProviderRoutes } from "./translationProviders.handlers";
import { configRoutes } from "./config.handlers";
import { MOCK_DOMAIN, type MockDomain } from "./domains";
import { examDeviceRoutes } from "./examDevice.handlers";
import { feedbackRoutes } from "./feedback.handlers";
import { mailSettingsRoutes } from "./mailSettings.handlers";
import { guideRoutes } from "./guides.handlers";
import { homeRoutes } from "./home.handlers";
import { identityAdminRoutes } from "./identityAdmin.handlers";
import { maintenanceRoutes } from "./maintenance.handlers";
import { mediaRoutes } from "./media.handlers";
import { mistakeRoutes } from "./mistakes.handlers";
import { reviewGameRoutes } from "./reviewGames.handlers";
import { notificationRoutes } from "./notification.handlers";
import { practiceSetRoutes } from "./practiceSets.handlers";
import { publicVideoRoutes } from "./publicVideos.handlers";
import { questionSetSharingRoutes } from "./questionSetSharing.handlers";
import type { MockRoute } from "./router";
import { seoRoutes } from "./seo.handlers";
import { videoRoutes } from "./video.handlers";
import { videoLibraryRoutes } from "./videoLibrary.handlers";
import { videoPracticeRoutes } from "./videoPractice.handlers";

/** Mock routes per domain; `NEXT_PUBLIC_MOCK_DOMAINS` picks which groups are installed. */
export const routeGroups: Record<MockDomain, MockRoute[]> = {
  [MOCK_DOMAIN.AUTH]: [...authRoutes, ...authSettingsRoutes],
  [MOCK_DOMAIN.NOTIFICATION]: notificationRoutes,
  [MOCK_DOMAIN.CONFIG]: configRoutes,
  [MOCK_DOMAIN.VIDEO]: [...videoRoutes, ...videoLibraryRoutes, ...videoPracticeRoutes, ...publicVideoRoutes],
  [MOCK_DOMAIN.MAINTENANCE]: maintenanceRoutes,
  [MOCK_DOMAIN.AUDIT]: auditRoutes,
  [MOCK_DOMAIN.SEO]: seoRoutes,
  [MOCK_DOMAIN.IDENTITY_ADMIN]: identityAdminRoutes,
  // No HTTP handlers: the mocked inbox is derived from the sample store (entities/instructor/inbox).
  [MOCK_DOMAIN.INBOX]: [],
  [MOCK_DOMAIN.ASSESSMENT]: questionSetSharingRoutes,
  [MOCK_DOMAIN.CAPTION_SOURCES]: captionSourceRoutes,
  [MOCK_DOMAIN.TRANSLATION_PROVIDERS]: translationProviderRoutes,
  // No HTTP handlers either: mocked classes live in the sample store the class screens read.
  [MOCK_DOMAIN.CLASSES]: [],
  [MOCK_DOMAIN.PRACTICE]: practiceSetRoutes,
  [MOCK_DOMAIN.MISTAKES]: mistakeRoutes,
  [MOCK_DOMAIN.REVIEW_GAMES]: reviewGameRoutes,
  [MOCK_DOMAIN.MEDIA]: mediaRoutes,
  // Nor here: mocked review cards live in the sample store the review screens read.
  [MOCK_DOMAIN.REVIEW]: [],
  // Mocked rounds live in the sample store the round screens read; only the device refusals answer.
  [MOCK_DOMAIN.ROUNDS]: examDeviceRoutes,
  [MOCK_DOMAIN.VIDEO_LESSONS]: [],
  [MOCK_DOMAIN.HOME]: homeRoutes,
  [MOCK_DOMAIN.GUIDES]: guideRoutes,
  [MOCK_DOMAIN.FEEDBACK]: feedbackRoutes,
  [MOCK_DOMAIN.MAIL_SETTINGS]: mailSettingsRoutes,
};
