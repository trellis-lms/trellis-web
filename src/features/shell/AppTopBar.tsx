"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { BreadcrumbItem, Breadcrumbs } from "@astryxdesign/core/Breadcrumbs";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Menu } from "@/ui/icons/lucide";
import { LocaleSwitcher } from "@/app/[locale]/_components/LocaleSwitcher";
import { ThemeToggle } from "@/app/[locale]/_components/ThemeToggle";
import { usePathname } from "@/i18n/navigation";
import { ACCOUNT_NAV_ITEM } from "@/shared/navigation/appAreas";
import type { AreaDef, AreaId, NavGroupDef } from "@/shared/navigation/appAreas.types";
import { useTrailName } from "@/shared/navigation/trailName.store";
import { currentNavItem, type NavContext } from "@/shared/navigation/appAreas.utils";
import { AppAccountMenu } from "./AppAccountMenu";
import { BrandLink } from "./BrandLink";
import { MOBILE_NAV_ID, NAMED_PAGES } from "./shell.constants";

// The inbox reads the whole sample store; every page shares this header, so it loads after the page.
const InboxBell = dynamic(
  () => import("@/features/notification/shared/InboxBell").then((mod) => mod.InboxBell),
  { ssr: false },
);

/**
 * A row inside the content panel, as tall as the sidebar's brand row so the two line up. From tablet
 * width it names the page from the area registry, with a trail when nested under an entry.
 */
export function AppTopBar({
  area,
  areas,
  groups,
  context,
  isMenuOpen,
  onToggleMenu,
}: {
  area: AreaId;
  areas: readonly AreaDef[];
  groups: readonly NavGroupDef[];
  context: NavContext;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
}) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  const item = currentNavItem([...groups, { titleKey: null, items: [ACCOUNT_NAV_ITEM] }], pathname);
  const label = item ? t(`nav.${item.labelKey}`) : undefined;
  const pageName = NAMED_PAGES[pathname];
  const trailName = useTrailName();

  const isBelowEntry = Boolean(item && label && pathname !== item.href);

  return (
    <>
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-4 sm:gap-3 md:px-6">
        <div className="-ml-2 shrink-0 xl:hidden">
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            icon={<Icon icon={Menu} size="sm" />}
            label={t("menu")}
            aria-expanded={isMenuOpen}
            aria-controls={MOBILE_NAV_ID}
            onClick={onToggleMenu}
          />
        </div>
        {/* Without a sidebar this is the way to the public home page. A phone's bar names no page:
            each page does that itself. */}
        <BrandLink
          className="shrink-0 xl:hidden"
          nameClassName="sr-only min-[360px]:not-sr-only md:sr-only"
        />
        <div className="min-w-0 flex-1">
          <div className="hidden md:block">
            {item && label ? (
              isBelowEntry ? (
                // Astryx crumbs default to min-width auto, so a long name would push the controls instead of truncating.
                <span className="block [&_li:last-child]:min-w-0 [&_li:last-child>span]:min-w-0 [&_li:not(:last-child)]:shrink-0 [&_li:not(:last-child)]:whitespace-nowrap [&_ol]:flex-nowrap">
                  <Breadcrumbs label={t("breadcrumbs")}>
                    <BreadcrumbItem href={item.href}>{label}</BreadcrumbItem>
                    <BreadcrumbItem isCurrent>
                      <span className="block truncate">
                        {trailName ?? (pageName ? t(`pages.${pageName}`) : t("breadcrumbDetail"))}
                      </span>
                    </BreadcrumbItem>
                  </Breadcrumbs>
                </span>
              ) : (
                <Text type="large" weight="semibold" maxLines={2}>
                  {label}
                </Text>
              )
            ) : pageName ? (
              <Text type="large" weight="semibold" maxLines={2}>
                {t(`pages.${pageName}`)}
              </Text>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          {/* Below `md` language and theme sit in the account sheet: the row has no room for them. */}
          <div className="hidden md:block">
            <LocaleSwitcher isCompact />
          </div>
          <InboxBell area={area} />
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <AppAccountMenu area={area} areas={areas} context={context} />
        </div>
      </div>
      {/* The way back to the section, which the bar itself has no room for on a phone. */}
      {item && label && isBelowEntry ? (
        <div className="shrink-0 border-b border-border px-4 py-2 md:hidden [&_a]:block [&_a]:truncate [&_li]:min-w-0 [&_ol]:flex-nowrap">
          <Breadcrumbs label={t("breadcrumbs")}>
            <BreadcrumbItem href={item.href} isCurrent={false}>
              {label}
            </BreadcrumbItem>
          </Breadcrumbs>
        </div>
      ) : null}
    </>
  );
}
