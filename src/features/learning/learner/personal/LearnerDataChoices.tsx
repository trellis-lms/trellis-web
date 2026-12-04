"use client";
import { useLocale, useTranslations } from "next-intl";
import { Switch } from "@astryxdesign/core/Switch";
import { LEARNER_IDENTITIES, LEARNER_PERSONAS } from "@/entities/learning/preview/learnerPreview.constants";
import { PLAN_ACTIONS } from "@/entities/learning/personalization/personalization.constants";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
import { LEARNER_CHOICE_POLICY } from "@/entities/learning/privacy/privacy.constants";
import { formatDateTime } from "@/shared/lib/format";
const DATA_CHOICES = ["personalization", "voice", "tutorHistory"] as const;
export function LearnerDataChoices({ voiceOnly = false }: { voiceOnly?: boolean }) {
  const t = useTranslations("learnerPrivacy"),
    locale = useLocale(),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const preferences = preview.model.preferences[LEARNER_IDENTITIES[preview.persona].id];
  if (!preferences || preview.persona === LEARNER_PERSONAS.NONE) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">{t("choices.title")}</h2>
      <p className="text-sm leading-relaxed text-fg-muted">{t("choices.note")}</p>
      {DATA_CHOICES.filter((key) => !voiceOnly || key === "voice").map((key) => (
        <Switch
          key={key}
          label={t(`choices.${key}.label`)}
          description={t(`choices.${key}.note`)}
          value={preferences[key]}
          isDisabled={action.pending}
          onChange={(value) => {
            void action.run({
              kind: PLAN_ACTIONS.PREFERENCES,
              revision: preferences.revision,
              value: { ...preferences, [key]: value },
            });
          }}
        />
      ))}
      <LearnerActionNotice error={action.error} />
      <details>
        <summary className="cursor-pointer text-xs text-fg-muted">{t("choices.details")}</summary>
        <p className="mt-2 text-xs text-fg-muted">
          {t("choices.updated", {
            date: formatDateTime(preferences.updatedAt, locale),
            version: LEARNER_CHOICE_POLICY,
          })}
        </p>
      </details>
    </section>
  );
}
