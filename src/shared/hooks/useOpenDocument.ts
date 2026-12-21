"use client";

import type { MouseEvent } from "react";
import { useLocale } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";

/**
 * Opens a page that sends its own security policy (the ones with the YouTube player). The browser
 * keeps the first document's policy across client-side navigation, so these pages need a new document.
 */
export function useOpenDocument() {
  const locale = useLocale() as Locale;
  const open = (href: string) => window.location.assign(getPathname({ href, locale }));
  return {
    open,
    /** For a link: a plain click loads a new document, a click for a new tab is left to the browser. */
    onLinkClick: (href: string) => (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      open(href);
    },
  };
}
