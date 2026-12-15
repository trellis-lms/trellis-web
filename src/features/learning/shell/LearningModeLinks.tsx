"use client";
import { useTranslations } from "next-intl";
import { SHELL_ROLES, type ShellRole } from "@/entities/learning/learning.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Link } from "@/i18n/navigation";
import { cn } from "@/ui/lib/cn";
import { useWorkspaceNavigation } from "../shared/WorkspaceNavigationContext";
import { learningDestination } from "./learningMode.navigation";
export function LearningAreaLinks({ role, mobile = false }: { role: ShellRole; mobile?: boolean }) {
  const t = useTranslations("teaching");
  const navigation = useWorkspaceNavigation();
  return (
    <nav
      aria-label={t("switchMode")}
      className={cn(
        "rounded-control border border-border p-1",
        mobile ? "mb-4 grid grid-cols-2 gap-1" : "mr-1 hidden gap-1 sm:flex",
      )}
    >
      {[
        { href: learningDestination(), label: t("learn"), active: role === SHELL_ROLES.LEARNER },
        { href: STUDIO_ROUTES.studioHome, label: t("teach"), active: role === SHELL_ROLES.INSTRUCTOR },
      ].map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-control px-2 py-1.5 text-center text-xs",
            item.active ? "bg-info-subtle font-medium text-fg-brand" : "text-fg-muted hover:bg-surface-hover",
          )}
          onClick={(event) => {
            if (
              navigation &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey &&
              event.button === 0
            ) {
              event.preventDefault();
              navigation.navigate(item.href);
            }
          }}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
