import { fillPath } from "@/shared/lib/url";

/** The admin screens that talk to the real backend; the fixture screens live under `/admin-preview`. */
export const ADMIN_ROUTES = {
  root: "/admin",
  users: "/admin/users",
  notifications: "/admin/notifications",
  maintenance: "/admin/settings/maintenance",
  audit: "/admin/audit",
  captionSources: "/admin/caption-sources",
  videos: "/admin/videos",
  user: (userId: string) => fillPath("/admin/users/:userId", { userId }),
} as const;
