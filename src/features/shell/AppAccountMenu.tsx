"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import {
  BookOpen,
  CircleHelp,
  CircleUserRound,
  GraduationCap,
  LogOut,
  MessageSquare,
  ShieldCheck,
} from "@/ui/icons/lucide";
import type { LucideIcon } from "lucide-react";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { usePathname } from "@/i18n/navigation";
import { useLogout } from "@/entities/auth/auth.queries";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaDef, AreaId } from "@/shared/navigation/appAreas.types";
import { landingOfArea, type NavContext } from "@/shared/navigation/appAreas.utils";
import { useGuardedNavigate } from "./navigation";

const FeedbackDialog = dynamic(
  () => import("@/features/feedback/shared/FeedbackDialog").then((module) => module.FeedbackDialog),
  { ssr: false },
);

/** The guide walks the teaching or learning screens of the sample. */
const GUIDED_ROUTES = [STUDIO_ROUTES.studioCohorts, LEARNING_ROUTES.myClasses];
const MENU_ALIGNMENT = "end";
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
  const tFeedback = useTranslations("feedback.send");
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const name = me?.displayName ?? t("nav.account");
  const initials = name
    .trim()
    .split(/\s+/u)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <>
      <DropdownMenu
        presentation="adaptive"
        alignment={MENU_ALIGNMENT}
        renderTrigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label={t("accountMenu")}
            className="flex min-w-0 items-center gap-2 rounded-control p-1 text-left hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-sunken text-sm font-medium">
              {initials}
            </span>
            <span className="hidden min-w-0 flex-col sm:flex">
              <span className="max-w-40 truncate text-sm font-semibold">{name}</span>
              <span className="text-xs text-fg-subtle">{t(`areas.${area}`)}</span>
            </span>
          </button>
        )}
        header={
          <div className="max-w-xs space-y-1 border-b border-border p-4">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-xs text-fg-muted">{me?.email}</p>
          </div>
        }
        items={[
          ...areas.map((item) => ({
            label: t(`areas.${item.id}`),
            icon: AREA_ICONS[item.id],
            description: item.id === area ? t("currentArea") : undefined,
            onClick: () => navigate(landingOfArea(item, context)),
          })),
          ...(areas.length > 0 ? [MENU_DIVIDER] : []),
          { label: t("nav.account"), icon: CircleUserRound, onClick: () => navigate(AUTH_ROUTES.account) },
          ...(GUIDED_ROUTES.some(isReleaseRouteAvailable)
            ? [
                {
                  label: t("guide"),
                  icon: CircleHelp,
                  onClick: () =>
                    void import("@/features/onboarding/shared/openRoleTour").then((module) =>
                      module.openRoleTour(pathname, context),
                    ),
                },
              ]
            : []),
          { label: tFeedback("title"), icon: MessageSquare, onClick: () => setIsFeedbackOpen(true) },
          { label: t("signOut"), icon: LogOut, isDisabled: logout.isPending, onClick: () => logout.mutate() },
        ]}
      />
      {isFeedbackOpen ? <FeedbackDialog onClose={() => setIsFeedbackOpen(false)} /> : null}
    </>
  );
}
