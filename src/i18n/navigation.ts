import { createElement, type ComponentProps } from "react";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware replacements for next/link and next/navigation. App code links with these so
 * the current locale prefix is kept; pass `{ locale }` to switch language.
 */
const { Link: LocaleLink, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);

export { redirect, usePathname, useRouter, getPathname };
// Only meaningful inside a `Link`, which renders the next/link this reads.
export { useLinkStatus } from "next/link";

export function Link(props: ComponentProps<typeof LocaleLink>) {
  const pathname = typeof props.href === "string" ? props.href : props.href.pathname;
  if (pathname && !isReleaseRouteAvailable(pathname)) return null;
  return createElement(LocaleLink, props);
}
