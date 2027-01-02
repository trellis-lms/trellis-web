"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { Spinner } from "@astryxdesign/core/Spinner";
import {
  BookOpen,
  CircleHelp,
  CircleUserRound,
  GraduationCap,
  Info,
  LogOut,
  ShieldCheck,
} from "@/ui/icons/lucide";
import type { LucideIcon } from "lucide-react";
import { LocaleSwitcher } from "@/app/[locale]/_components/LocaleSwitcher";
import { ThemeToggle } from "@/app/[locale]/_components/ThemeToggle";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useStartTeachingEntry } from "@/features/teaching/shared/useStartTeachingEntry";
import { usePathname, useRouter } from "@/i18n/navigation";
import { useLogout } from "@/entities/auth/auth.queries";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaDef, AreaId } from "@/shared/navigation/appAreas.types";
import { landingOfArea, type NavContext } from "@/shared/navigation/appAreas.utils";
import { useGuardedNavigate } from "./navigation";

/** The guide walks the teaching or learning screens of the sample. */
const GUIDED_ROUTES = [STUDIO_ROUTES.studioCohorts, LEARNING_ROUTES.myClasses];
const MENU_ALIGNMENT = "end";
const AVATAR_SIZE = 40;
// Below the width where the header drops language and theme, the menu carries them and is a sheet for
// any pointer: a popover hanging under the header runs off a short window.
const NARROW_QUERY = "(max-width: 767px)";
// On wider screens the longest menu has to show all its rows: the default cap is 300px.
const MENU_MAX_HEIGHT = 640;
const MENU_DIVIDER = { type: "divider" } as const;
const AREA_ICONS: Record<AreaId, LucideIcon> = {
  [AREA_IDS.LEARNER]: BookOpen,
  [AREA_IDS.INSTRUCTOR]: GraduationCap,
  [AREA_IDS.ADMIN]: ShieldCheck,
};

export function AppAccountMenu({
  area,
  areas,
  context,
}: {
  area: AreaId;
  areas: readonly AreaDef[];
  context: NavContext;
}) {
  const t = useTranslations("shell");
  const me = useAuthenticatedUser();
  const logout = useLogout();
  const navigate = useGuardedNavigate();
  const pathname = usePathname();
  const teaching = useStartTeachingEntry(() => navigate(STUDIO_ROUTES.studioHome));
  const name = me?.displayName ?? t("nav.account");
  const isNarrow = useMediaQuery(NARROW_QUERY);
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [target, setTarget] = useState<AreaId | null>(null);
  const [isPending, startTransition] = useTransition();
  const switching = isPending ? target : null;
  const switchingLabel = switching ? t("switchingTo", { area: t(`areas.${switching}`) }) : undefined;

  const openChanged = (open: boolean) => {
    setIsOpen(open);
    // The rows are buttons, so nothing prefetches them as it would a link.
    if (open)
      areas
        .filter((item) => item.id !== area)
        .forEach((item) => router.prefetch(landingOfArea(item, context)));
  };

  const switchArea = (item: AreaDef) => {
    setTarget(item.id);
    startTransition(() => {
      navigate(landingOfArea(item, context));
      // Held back by the transition, so the menu and its spinner stay until the new screen is drawn.
      setIsOpen(false);
    });
  };

  return (
    <>
      <DropdownMenu
        isMenuOpen={isOpen}
        onOpenChange={openChanged}
        presentation={isNarrow ? "bottom-sheet" : "adaptive"}
        alignment={MENU_ALIGNMENT}
        menuMaxHeight={MENU_MAX_HEIGHT}
        // Titles the phone's sheet, which would otherwise repeat the button's "Open account menu".
        aria-label={t("nav.account")}
        renderTrigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label={t("accountMenu")}
            className="flex min-w-0 items-center gap-2 rounded-control p-1 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span aria-hidden className="relative shrink-0">
              <Avatar name={name} size={AVATAR_SIZE} tooltip={false} />
              {/* Still says "working" if the menu is closed before the screen changes. */}
              {switching ? (
                <span className="absolute inset-0 grid place-items-center rounded-full bg-surface">
                  <Spinner size="sm" />
                </span>
              ) : null}
            </span>
            <span className="hidden min-w-0 flex-col sm:flex">
              <span className="max-w-40 truncate text-sm font-semibold">{name}</span>
              <span className="text-xs text-fg-subtle">{t(`areas.${area}`)}</span>
            </span>
          </button>
        )}
        header={
          <div className="space-y-1 border-b border-border py-3 sm:max-w-xs sm:p-4">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-xs text-fg-muted">{me?.email}</p>
          </div>
        }
        footer={
          <div className="flex items-center justify-between gap-2 border-t border-border py-3 sm:px-4 md:hidden">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
        }
        items={[
          ...areas.map((item) => ({
            label: t(`areas.${item.id}`),
            icon: AREA_ICONS[item.id],
            description: item.id === area ? t("currentArea") : undefined,
            endContent: item.id === switching ? <Spinner size="sm" aria-label={switchingLabel} /> : undefined,
            isDisabled: isPending,
            hasCloseOnSelect: false,
            onClick: () => switchArea(item),
          })),
          ...teaching.items.map((item) => ({ ...item, isDisabled: isPending })),
          ...(areas.length > 0 ? [MENU_DIVIDER] : []),
          {
            label: t("nav.account"),
            icon: CircleUserRound,
            isDisabled: isPending,
            onClick: () => navigate(AUTH_ROUTES.account),
          },
          ...(GUIDED_ROUTES.some(isReleaseRouteAvailable)
            ? [
                {
                  label: t("guide"),
                  icon: CircleHelp,
                  isDisabled: isPending,
                  onClick: () =>
                    void import("@/features/onboarding/shared/openRoleTour").then((module) =>
                      module.openRoleTour(pathname, context),
                    ),
                },
              ]
            : []),
          {
            label: t("about"),
            icon: Info,
            isDisabled: isPending,
            onClick: () => navigate(SITE_ROUTES.about),
          },
          {
            label: t("signOut"),
            icon: LogOut,
            isDisabled: isPending || logout.isPending,
            onClick: () => logout.mutate(),
          },
        ]}
      />
      <span role="status" className="sr-only">
        {switchingLabel}
      </span>
      {teaching.dialog}
    </>
  );
}
