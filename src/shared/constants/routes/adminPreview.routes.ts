import { fillPath } from "@/shared/lib/url";

export const ADMIN_PREVIEW_ROUTES = {
  root: "/admin-preview",
  users: "/admin-preview/users",
  roles: "/admin-preview/roles",
  permissions: "/admin-preview/permissions",
  grants: "/admin-preview/grants",
  organizations: "/admin-preview/organizations",
  cohorts: "/admin-preview/cohorts",
  courses: "/admin-preview/courses",
  audit: "/admin-preview/audit",
  privacy: "/admin-preview/privacy-requests",
  settings: "/admin-preview/settings",
  flags: "/admin-preview/settings/feature-flags",
  announcements: "/admin-preview/announcements",
  organization: (resourceId: string) => fillPath("/admin-preview/organizations/:resourceId", { resourceId }),
  cohort: (resourceId: string) => fillPath("/admin-preview/cohorts/:resourceId", { resourceId }),
  course: (resourceId: string) => fillPath("/admin-preview/courses/:resourceId", { resourceId }),
  privacyRequest: (requestId: string) =>
    fillPath("/admin-preview/privacy-requests/:requestId", { requestId }),
  announcement: (announcementId: string) =>
    fillPath("/admin-preview/announcements/:announcementId", { announcementId }),
  user: (userId: string) => fillPath("/admin-preview/users/:userId", { userId }),
  role: (roleId: string) => fillPath("/admin-preview/roles/:roleId", { roleId }),
} as const;
