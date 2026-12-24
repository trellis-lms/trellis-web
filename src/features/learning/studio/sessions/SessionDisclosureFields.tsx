"use client";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  SESSION_CHANNELS,
  SESSION_DISCLOSURES as D,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { releasesAtHandIn } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { STATEMENT_SCORING } from "@/entities/learning/assessment/scoring.constants";
import type { SessionSettings } from "@/entities/instructor/sessions/assessmentSession.types";
import { ReleaseAtHandInField, StatementScoringField } from "./shared/ResultRuleFields";

export function SessionDisclosureFields({
  settings,
  maximum,
  onChange,
  isReadOnly,
  isScoringLocked,
  hasStatements,
}: {
  settings: SessionSettings;
  maximum: number;
  onChange: (settings: SessionSettings) => void;
  isReadOnly: boolean;
  /** Papers already handed in keep the way they were marked. */
  isScoringLocked: boolean;
  hasStatements: boolean;
}) {
  const t = useTranslations("instructor.sessions");
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="sr-only">{t("visibilitySettings")}</legend>
      {hasStatements ? (
        <StatementScoringField
          value={settings.statementScoring ?? STATEMENT_SCORING.ALL_OR_NOTHING}
          isDisabled={isReadOnly || isScoringLocked}
          onChange={(statementScoring) => onChange({ ...settings, statementScoring })}
        />
      ) : null}
      <ReleaseAtHandInField
        value={releasesAtHandIn(settings)}
        isDisabled={isReadOnly}
        onChange={(releaseAtHandIn) => onChange({ ...settings, releaseAtHandIn })}
      />
      <section className="grid min-w-0 gap-3 @md:grid-cols-2">
        {SESSION_CHANNELS.map((channel) => (
          <Selector
            key={channel}
            label={t(channel)}
            value={settings.disclosure[channel]}
            onChange={(value) => {
              const rule = Object.values(D).find((rule) => rule === value);
              if (rule) onChange({ ...settings, disclosure: { ...settings.disclosure, [channel]: rule } });
            }}
            options={Object.values(D).map((value) => ({ value, label: t(value) }))}
            isDisabled={isReadOnly}
          />
        ))}
        {SESSION_CHANNELS.some((channel) => settings.disclosure[channel] === D.THRESHOLD) ? (
          <NumberInput
            label={t("thresholdValue")}
            value={settings.threshold}
            min={0}
            max={maximum}
            onChange={(threshold) => onChange({ ...settings, threshold })}
            isDisabled={isReadOnly}
          />
        ) : null}
      </section>
      <CheckboxInput
        label={t("hideIncorrectAnswers")}
        description={t("hideIncorrectNote")}
        value={settings.hideIncorrectAnswers}
        isDisabled={isReadOnly}
        onChange={(hideIncorrectAnswers) => onChange({ ...settings, hideIncorrectAnswers })}
      />
    </fieldset>
  );
}
