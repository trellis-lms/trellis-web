/** The sample notification screens. */
export const NOTIFICATION_ROUTES = {
  notifications: "/notifications",
  /** Posted notices; `/notifications` itself is the person's inbox once that is served. */
  announcements: "/notifications?view=notices",
  notificationDetail: (notificationCode: string) => `/notifications/${encodeURIComponent(notificationCode)}`,
} as const;
