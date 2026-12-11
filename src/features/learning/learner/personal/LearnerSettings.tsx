"use client";
import { useLocale, useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { LearningPreferencesForm } from "./LearningPreferencesForm";
import { LearnerDataChoices } from "./LearnerDataChoices";
import { useDeviceTimeZone } from "@/shared/hooks/useDeviceTimeZone";
export function LearnerSettings() {
  const t = useTranslations("learnerPrivacy"),
    tCommon = useTranslations("common"),
    locale = useLocale(),
    timeZone = useDeviceTimeZone(),
    preview = useLearnerPreview();
  if (preview.persona === LEARNER_PERSONAS.NONE)
    return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return (
    <section className="min-w-0 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("settingsTitle")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t("settingsNote")}</p>
      </header>
      <LearnerDataChoices />
      <section className="space-y-2 border-y border-border py-4">
        <h2 className="text-lg font-semibold">{t("display.title")}</h2>
        <p className="text-sm">{t("display.language", { value: tCommon(`locale.${locale}`) })}</p>
        <p className="text-sm">{t("display.timeZone", { value: timeZone ?? t("display.device") })}</p>
        <p className="text-xs text-fg-muted">{t("display.note")}</p>
      </section>
      <LearningPreferencesForm />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("requests.title")}</h2>
        <p className="text-sm text-fg-muted">{t("requests.note")}</p>
        <Button label={t("requests.open")} href={R.privacy} />
      </section>
    </section>
  );
}
