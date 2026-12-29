"use client";

import { useTranslations } from "next-intl";
import { navPageOf } from "@/shared/navigation/pagePath";

/** A page's address said in words: the menu entry it sits under, or nothing when it has none. */
export function usePageName(): (path: string) => string | undefined {
  const t = useTranslations("shell.nav");
  const tFeedback = useTranslations("feedback.page");
  return (path) => {
    const page = navPageOf(path);
    if (!page) return undefined;
    const name = t(page.item.labelKey);
    return page.isExact ? name : tFeedback("inside", { name });
  };
}
