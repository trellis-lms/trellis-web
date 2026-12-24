"use client";

import type { MouseEvent } from "react";
import { useLocale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";

/**
 * Link props into a session page (card review, mistake practice). A sentence plays its own video,
 * which needs the security headers of that route (see REVIEW_SESSION_PATH), so a plain click loads
 * a new document.
 */
export function useSessionLink() {
  const locale = useLocale() as Locale;
  return (href: string) => ({
    href,
    onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      window.location.assign(getPathname({ href, locale }));
    },
  });
}
