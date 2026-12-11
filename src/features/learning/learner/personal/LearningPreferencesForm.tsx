"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import {
  DAILY_MINUTES,
  LEARNING_GOALS,
  PLAN_ACTIONS,
} from "@/entities/learning/personalization/personalization.constants";
import { LEARNER_IDENTITIES } from "@/entities/learning/preview/learnerPreview.constants";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
export function LearningPreferencesForm() {
  const t = useTranslations("learnerJourney"),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const preferences = preview.model.preferences[LEARNER_IDENTITIES[preview.persona].id];
  const [minutes, setMinutes] = useState(preferences?.dailyMinutes ?? DAILY_MINUTES[1]);
  const [goal, setGoal] = useState(preferences?.goal ?? LEARNING_GOALS.BALANCED);
  const [saved, setSaved] = useState(false);
  if (!preferences) return null;
  const dirty = minutes !== preferences.dailyMinutes || goal !== preferences.goal;
  return (
    <section className="space-y-4 border-b border-border pb-5">
      <h2 className="text-lg font-semibold">{t("plan.preferences")}</h2>
      <section className="grid gap-4 sm:grid-cols-2">
        <Selector
          label={t("plan.goal")}
          value={goal}
          isDisabled={action.pending}
          options={Object.values(LEARNING_GOALS).map((value) => ({ value, label: t(`plan.goals.${value}`) }))}
          onChange={(value) => {
            const next = Object.values(LEARNING_GOALS).find((item) => item === value);
            if (next) {
              setGoal(next);
              setSaved(false);
            }
          }}
        />
        <Selector
          label={t("plan.dailyMinutes")}
          value={String(minutes)}
          isDisabled={action.pending}
          options={DAILY_MINUTES.map((value) => ({
            value: String(value),
            label: t("minutes", { count: value }),
          }))}
          onChange={(value) => {
            const next = DAILY_MINUTES.find((item) => String(item) === value);
            if (next) {
              setMinutes(next);
              setSaved(false);
            }
          }}
        />
      </section>
      <section className="flex flex-wrap gap-2">
        <Button
          size="sm"
          label={t("save")}
          variant="primary"
          isLoading={action.pending}
          isDisabled={!dirty}
          onClick={() => {
            void action
              .run({
                kind: PLAN_ACTIONS.PREFERENCES,
                value: { ...preferences, goal, dailyMinutes: minutes },
                revision: preferences.revision,
              })
              .then((result) => {
                if (result?.ok) setSaved(true);
              });
          }}
        />
        <Button
          size="sm"
          label={t("cancel")}
          isDisabled={action.pending}
          onClick={() => {
            setMinutes(preferences.dailyMinutes);
            setGoal(preferences.goal);
            setSaved(false);
            action.clearError();
          }}
        />
      </section>
      <LearnerActionNotice error={action.error} saved={saved} />
    </section>
  );
}
