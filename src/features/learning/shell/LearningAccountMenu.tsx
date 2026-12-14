"use client";

import { useTranslations } from "next-intl";
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu";
import { BookOpen, GraduationCap, LogOut, CircleUserRound, Home } from "@/ui/icons/lucide";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { useLogout } from "@/entities/auth/auth.queries";
import { SHELL_ROLES, type ShellRole } from "@/entities/learning/learning.constants";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useRouter } from "@/i18n/navigation";
import { useOptionalInstructorPreview } from "../studio/shared/preview/InstructorPreviewContext";
import { useWorkspaceNavigation } from "../shared/WorkspaceNavigationContext";
import { learningDestination } from "./learningMode.navigation";
import { isOverviewAvailable } from "@/entities/overview/overview.utils";
import { OVERVIEW_ROUTES } from "@/shared/constants/routes/overview.routes";
const MENU_ALIGNMENT = "end";
const MENU_DIVIDER = { type: "divider" } as const;

export function LearningAccountMenu({ role }: { role: ShellRole }) {
  const t = useTranslations("teaching");
  const me = useAuthenticatedUser();
  const preview = useOptionalInstructorPreview();
  const logout = useLogout();
  const router = useRouter();
  const navigation = useWorkspaceNavigation();
  const name = me?.displayName ?? t("account");
  const mode = role === SHELL_ROLES.INSTRUCTOR ? t("teach") : t("learn");
  const initials = name
    .trim()
    .split(/\s+/u)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const navigate = (href: string) => (navigation ? navigation.navigate(href) : router.push(href));
  return (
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
            <span className="text-xs text-fg-subtle">{mode}</span>
          </span>
        </button>
      )}
      header={
        <div className="max-w-xs space-y-1 border-b border-border p-4">
          <p className="truncate font-semibold">{name}</p>
          <p className="truncate text-xs text-fg-muted">{me?.email}</p>
          <p className="text-xs text-fg-muted">
            {t("activeContext", { context: t(`contexts.${preview?.context ?? "personal"}`) })}
          </p>
        </div>
      }
      items={[
        ...(isOverviewAvailable()
          ? [{ label: t("overview"), icon: Home, onClick: () => navigate(OVERVIEW_ROUTES.home) }]
          : []),
        {
          label: t("learn"),
          icon: BookOpen,
          onClick: () => navigate(learningDestination()),
          description: role === SHELL_ROLES.LEARNER ? t("currentMode") : undefined,
        },
        {
          label: t("teach"),
          icon: GraduationCap,
          onClick: () => navigate(STUDIO_ROUTES.studioHome),
          description: role === SHELL_ROLES.INSTRUCTOR ? t("currentMode") : undefined,
        },
        MENU_DIVIDER,
        { label: t("settings"), icon: CircleUserRound, onClick: () => navigate(AUTH_ROUTES.account) },
        { label: t("signOut"), icon: LogOut, isDisabled: logout.isPending, onClick: () => logout.mutate() },
      ]}
    />
  );
}
