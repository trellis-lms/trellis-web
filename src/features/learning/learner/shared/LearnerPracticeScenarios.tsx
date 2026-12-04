"use client";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { PERSONALIZATION_MODES } from "@/entities/learning/personalization/personalization.constants";
import { TUTOR_MODES } from "@/entities/learning/tutor/tutor.constants";
import { PRONUNCIATION_MODES } from "@/entities/learning/pronunciation/pronunciation.constants";
import { useLearnerPreview } from "./LearnerPreviewContext";
export function LearnerPracticeScenarios() {
  const t = useTranslations("learnerJourney"),
    tTutor = useTranslations("learnerTutor"),
    tVoice = useTranslations("learnerVoice"),
    tLibrary = useTranslations("learnerLibrary"),
    preview = useLearnerPreview();
  return (
    <section className="mt-4 space-y-4">
      <section className="grid gap-4 md:grid-cols-3">
        <Selector
          label={t("scenario.label")}
          value={preview.personalizationMode}
          onChange={(value) => {
            const next = Object.values(PERSONALIZATION_MODES).find((item) => item === value);
            if (next) preview.setPersonalizationMode(next);
          }}
          options={Object.values(PERSONALIZATION_MODES).map((value) => ({
            value,
            label: t(`scenario.modes.${value}`),
          }))}
        />
        <Selector
          label={tTutor("scenario")}
          value={preview.tutorMode}
          onChange={(value) => {
            const next = Object.values(TUTOR_MODES).find((item) => item === value);
            if (next) preview.setTutorMode(next);
          }}
          options={Object.values(TUTOR_MODES).map((value) => ({ value, label: tTutor(`modes.${value}`) }))}
        />
        <Selector
          label={tVoice("scenario")}
          value={preview.pronunciationMode}
          onChange={(value) => {
            const next = Object.values(PRONUNCIATION_MODES).find((item) => item === value);
            if (next) preview.setPronunciationMode(next);
          }}
          options={Object.values(PRONUNCIATION_MODES).map((value) => ({
            value,
            label: tVoice(`modes.${value}`),
          }))}
        />
      </section>
      <section className="flex flex-wrap gap-2">
        <Button
          label={tLibrary("revokeSource")}
          size="sm"
          onClick={() => preview.setSourcesAvailable(false)}
        />
        <Button
          label={tLibrary("restoreSource")}
          size="sm"
          onClick={() => preview.setSourcesAvailable(true)}
        />
      </section>
    </section>
  );
}
