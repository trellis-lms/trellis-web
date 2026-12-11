"use client";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { CONTENT_VIEWS } from "@/entities/adminContent/adminContent.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { cn } from "@/ui/lib/cn";
export function ContentNavigation({
  active,
}: {
  active: (typeof CONTENT_VIEWS)[keyof typeof CONTENT_VIEWS];
}) {
  const t = useTranslations("adminContent");
  const { can } = useAdminPreview();
  return (
    <nav aria-label={t("navigation")} className="flex flex-wrap gap-2 border-b border-border pb-3">
      {[
        {
          key: CONTENT_VIEWS.QUESTIONS,
          href: ADMIN_PREVIEW_ROUTES.questions,
          capability: CAPABILITIES.QUESTIONS_READ,
        },
        {
          key: CONTENT_VIEWS.DATASETS,
          href: ADMIN_PREVIEW_ROUTES.datasets,
          capability: CAPABILITIES.DATASETS_READ,
        },
      ]
        .filter((item) => can(item.capability))
        .map((item) => (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active === item.key ? "page" : undefined}
            className={cn(
              "rounded-control px-3 py-2 text-sm",
              active === item.key
                ? "bg-info-subtle font-medium text-fg-brand"
                : "text-fg-muted hover:bg-surface-hover",
            )}
          >
            {t(`views.${item.key}`)}
          </Link>
        ))}
    </nav>
  );
}
