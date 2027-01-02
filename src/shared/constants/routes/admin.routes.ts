import { fillPath } from "@/shared/lib/url";

/** The admin screens that talk to the real backend; the fixture screens live under `/admin-preview`. */
export const ADMIN_ROUTES = {
  root: "/admin",
  users: "/admin/users",
  notifications: "/admin/notifications",
  maintenance: "/admin/settings/maintenance",
  signIn: "/admin/settings/sign-in",
  seo: "/admin/settings/seo",
  audit: "/admin/audit",
  captionSources: "/admin/caption-sources",
  translation: "/admin/ai-translation",
  videos: "/admin/videos",
  examDevices: "/admin/exam-devices",
  feedback: "/admin/feedback",
  email: "/admin/email",
  user: (userId: string) => fillPath("/admin/users/:userId", { userId }),
  userAccess: (userId: string) => `${fillPath("/admin/users/:userId", { userId })}?tab=access`,
  userSessions: (userId: string) => `${fillPath("/admin/users/:userId", { userId })}?tab=sessions`,
} as const;
