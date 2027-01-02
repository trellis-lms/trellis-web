"use client";

import { useRouter } from "@/i18n/navigation";

export type PrefetchIntentHandlers = {
  onMouseEnter: () => void;
  onFocus: () => void;
  onTouchStart: () => void;
};

/**
 * For links that are always on screen, used with `prefetch={false}`: a route is fetched when the
 * user heads for it, not because its link is visible. Next drops repeats while its copy is fresh.
 */
export function usePrefetchOnIntent(): (href: string) => PrefetchIntentHandlers {
  const router = useRouter();
  return (href) => {
    const prefetch = () => router.prefetch(href);
    return { onMouseEnter: prefetch, onFocus: prefetch, onTouchStart: prefetch };
  };
}
