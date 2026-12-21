import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
/** Links the top bar's menu button to the panel it opens. */
export const MOBILE_NAV_ID = "app-mobile-nav";

/** Pages under a menu entry that have a name of their own for the trail; the rest read "details". */
export const NAMED_PAGES: Readonly<Record<string, "reviewSession" | undefined>> = {
  [LEARNING_ROUTES.reviewSession()]: "reviewSession",
};
