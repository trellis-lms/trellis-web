import { fillPath } from "@/shared/lib/url";

export const ADMIN_PREVIEW_ROUTES = {
  root: "/admin-preview",
  users: "/admin-preview/users",
  roles: "/admin-preview/roles",
  permissions: "/admin-preview/permissions",
  grants: "/admin-preview/grants",
  user: (userId: string) => fillPath("/admin-preview/users/:userId", { userId }),
  role: (roleId: string) => fillPath("/admin-preview/roles/:roleId", { roleId }),
} as const;
