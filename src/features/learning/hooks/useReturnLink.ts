"use client";
import { usePathname } from "@/i18n/navigation";
import { withReturnTo } from "@/shared/navigation/returnTo";

/** Builds links to detail pages that remember this page, for their back button. */
export function useReturnLink(): (href: string) => string {
  const pathname = usePathname();
  return (href) => withReturnTo(href, pathname);
}
