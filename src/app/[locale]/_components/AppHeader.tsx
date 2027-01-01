"use client";

import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { AuthMenu, AuthMenuEntries } from "@/features/auth/forms/AuthMenu";
import { RegisterMenuLink } from "@/features/auth/forms/RegisterMenuLink";
import { GraduationCap, Menu } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { Container } from "@/ui/layout/Container";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { HEADER_NAV, isNavHiddenOn, isNavVisible } from "./SiteNav.constants";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

// The drawer stays out of the public pages' first load until somebody asks for it.
const MenuDrawer = dynamic(() => import("@/ui/layout/MenuDrawer").then((module) => module.MenuDrawer), {
  loading: () => null,
});
const SITE_MENU_ID = "site-menu";

/*
 * The underline grows from the centre on hover. A pseudo-element, so the link's box and the row's
 * height never change while it animates.
 */
const NAV_LINK_CLASSES =
  "relative flex items-center px-2 text-sm font-medium whitespace-nowrap text-fg-muted transition-colors duration-fast ease-standard after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:origin-center after:scale-x-0 after:bg-brand after:transition-transform after:duration-normal after:ease-emphasized hover:text-fg hover:after:scale-x-100 2xl:px-3 2xl:after:inset-x-3";

export function AppHeader({ isDemo }: { isDemo: boolean }) {
  const t = useTranslations("home.nav");
  const { closed } = useAreaSwitches();
  const pathname = usePathname();
  const entries = HEADER_NAV.filter(
    (entry) =>
      isRouteOpen(entry.href, closed) &&
      isNavVisible(entry.visibility, { isDemo }) &&
      !isNavHiddenOn(entry, pathname),
  );
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasOpenedMenu, setHasOpenedMenu] = useState(false);

  return (
    <header data-site-header className="sticky top-0 z-sticky scroll-raise border-b border-border bg-surface">
      <Container className="flex h-16 items-center justify-between gap-3 lg:gap-4">
        {/* Brand and navigation on the left, controls on the right: the same split as the signed-in bar. */}
        <div className="flex min-w-0 items-center gap-3 self-stretch lg:gap-4">
          <button
            type="button"
            onClick={() => {
              setHasOpenedMenu(true);
              setIsMenuOpen(true);
            }}
            aria-label={t("openMenu")}
            aria-expanded={isMenuOpen}
            aria-controls={SITE_MENU_ID}
            className="-ml-2 grid size-9 shrink-0 place-items-center self-center rounded-control text-fg-muted hover:bg-surface-hover hover:text-fg xl:hidden"
          >
            <Icon icon={Menu} size="sm" />
          </button>
          <Link href={SITE_ROUTES.home} className="flex shrink-0 items-center gap-2 self-center">
            <span className="grid size-8 place-items-center rounded-control bg-brand text-on-brand">
              <Icon icon={GraduationCap} size="md" />
            </span>
            <span className="text-lg font-semibold text-fg">{t("brandName")}</span>
          </Link>

          {entries.length > 0 ? (
            <nav
              aria-label={t("label")}
              // The logo leads home too, so that link is the one to go when the row is short.
              className="hidden items-stretch self-stretch border-l border-border pl-3 xl:flex"
            >
              {entries.map((entry) => (
                <Link
                  key={entry.key}
                  href={entry.href}
                  className={cn(NAV_LINK_CLASSES, entry.key === "home" && "hidden 2xl:flex")}
                >
                  {t(entry.key)}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Not in the design, but without them neither theme nor language is reachable here. */}
          {/* Below `md` these move into the menu: a narrow row has room for the brand and the account only. */}
          <div className="hidden items-center gap-2 md:flex">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <AuthMenu />
        </div>
      </Container>

      {/* Below `xl` the nav lives here instead of being unreachable. */}
      {hasOpenedMenu ? (
        <MenuDrawer id={SITE_MENU_ID} title={t("brandName")} isOpen={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <nav
            aria-label={t("label")}
            className="flex flex-col gap-1"
            // Every way onward closes it, the buttons drawn as links included.
            onClick={(event) => {
              if ((event.target as Element).closest("a")) setIsMenuOpen(false);
            }}
          >
            {entries.map((entry) => (
              <Link
                key={entry.key}
                href={entry.href}
                className="rounded-control px-3 py-2 text-sm text-fg-muted hover:bg-surface-hover hover:text-fg"
              >
                {t(entry.key)}
              </Link>
            ))}
            <AuthMenuEntries />
            <RegisterMenuLink className="self-start sm:hidden" />
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-3 md:hidden">
              <LocaleSwitcher />
              <ThemeToggle />
            </div>
          </nav>
        </MenuDrawer>
      ) : null}
    </header>
  );
}
