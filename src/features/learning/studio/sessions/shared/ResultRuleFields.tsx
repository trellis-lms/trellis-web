"use client";
import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { STATEMENT_SCORING, type StatementScoring } from "@/entities/learning/assessment/scoring.constants";

/** Whether a fully marked paper opens its results the moment it is handed in. */
export function ReleaseAtHandInField({
  value,
  isDisabled,
  onChange,
}: {
  value: boolean;
  isDisabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const t = useTranslations("examRounds.form");
  return (
    <CheckboxInput
      label={t("releaseAtHandIn")}
      description={t("releaseAtHandInNote")}
      value={value}
      isDisabled={isDisabled}
      onChange={onChange}
    />
  );
}

/** How a true/false statement set is marked; only for an exam that has one. */
export function StatementScoringField({
  value,
  isDisabled,
  onChange,
}: {
  value: StatementScoring;
  isDisabled: boolean;
  onChange: (value: StatementScoring) => void;
}) {
  const t = useTranslations("examRounds");
  return (
    <RadioList
      label={t("form.statementScoring")}
      value={value}
      isDisabled={isDisabled}
      onChange={(next) => {
        const scoring = Object.values(STATEMENT_SCORING).find((item) => item === next);
        if (scoring) onChange(scoring);
      }}
    >
      {Object.values(STATEMENT_SCORING).map((scoring) => (
        <RadioListItem
          key={scoring}
          value={scoring}
          label={t(`statementScoring.${scoring}`)}
          description={t(`statementScoringNotes.${scoring}`)}
        />
      ))}
    </RadioList>
  );
}
