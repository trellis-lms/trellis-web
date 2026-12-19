"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useAuthenticatedUser } from "@/features/auth/shared/AuthenticatedUserContext";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
const WELCOME_ACTIONS = [
  { key: "class", href: STUDIO_ROUTES.studioCohorts },
  { key: "bank", href: STUDIO_ROUTES.studioQuestionBank },
  { key: "homework", href: STUDIO_ROUTES.studioAssessments },
  { key: "import", href: STUDIO_ROUTES.studioQuestionImport },
] as const;

export function PersonalTeachingWelcome() {
  const t = useTranslations("teaching");
  const user = useAuthenticatedUser();
  return (
    <section className="space-y-4 rounded-card border border-border bg-info-subtle p-5 md:p-6">
      <div>
        <p className="text-xs font-medium text-fg-brand">{t("contexts.personal")}</p>
        <h1 className="mt-2 text-2xl font-semibold">
          {t("welcome.title", { name: user?.displayName ?? t("account") })}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-fg-muted">{t("welcome.description")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {WELCOME_ACTIONS.map((item) => (
          <div key={item.key} className="rounded-control border border-border bg-surface p-4">
            <h2 className="font-semibold">{t(`welcome.${item.key}.title`)}</h2>
            <p className="mt-2 text-sm text-fg-muted">{t(`welcome.${item.key}.description`)}</p>
            <Button
              className="mt-4"
              size="sm"
              variant="secondary"
              label={t(`welcome.${item.key}.action`)}
              href={item.href}
            />
          </div>
        ))}
      </div>
      <p className="text-xs text-fg-muted">{t("sessionOnly")}</p>
    </section>
  );
}
