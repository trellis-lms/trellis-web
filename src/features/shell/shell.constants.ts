import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
/** Links the top bar's menu button to the panel it opens. */
export const MOBILE_NAV_ID = "app-mobile-nav";

/**
 * Pages with a name of their own: under a menu entry it ends the trail (the rest read "details"),
 * and a page with no entry, like the inbox the bell opens, shows it as its title.
 */
export const NAMED_PAGES: Readonly<
  Record<
    string,
    "reviewSession" | "notifications" | "rounds" | "publicVideos" | "signInMethods" | "seo" | undefined
  >
> = {
  [VIDEO_STUDY_ROUTES.publicList]: "publicVideos",
  [NOTIFICATION_ROUTES.notifications]: "notifications",
  [STUDIO_ROUTES.studioNotifications]: "notifications",
  [LEARNING_ROUTES.reviewSession()]: "reviewSession",
  [STUDIO_ROUTES.studioSessions]: "rounds",
  [ADMIN_ROUTES.signIn]: "signInMethods",
  [ADMIN_ROUTES.seo]: "seo",
};
