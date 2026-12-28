"use client";
import type { ReleaseChannel } from "@/entities/examRounds/examRounds.types";
import { effectiveRelease } from "@/entities/examRounds/examRounds.release";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  DEFAULT_LEAVE_LIMIT,
  FORM_FIELDS,
  LATE_POLICIES,
  RELEASE_CHANNELS,
  RELEASE_RULES,
  ROUND_LIMITS,
  ROUND_MODES,
  type RoundField,
  type ViolationCode,
} from "@/entities/examRounds/examRounds.constants";
import {
  leaveLimitFor,
  modePreset,
  type FormProblems,
  type RoundForm,
} from "@/entities/examRounds/examRounds.form";
import { toApiDateTime } from "@/shared/lib/apiDateTime";
import { viewerTimeZone } from "@/shared/lib/timeZone";
import { toLocalWallClock } from "@/shared/lib/wallClock";
import { InstructorRichTextField } from "../../shared/InstructorRichTextField";
import { ReleaseAtHandInField, StatementScoringField } from "../shared/ResultRuleFields";
import { RoundAudienceFields, type AudienceProps } from "./RoundAudienceFields";

const REQUIRED: ViolationCode = "REQUIRED";
const isEmptyPick = (code: ViolationCode) => code === REQUIRED;

const ERROR = "error" as const;

/** What the round's state still lets change; mirrors what the server would refuse. */
export type RoundLocks = {
  isReadOnly: boolean;
  audience: boolean;
  opensAt: boolean;
  window: boolean;
  rules: boolean;
};

export const NO_LOCKS: RoundLocks = {
  isReadOnly: false,
  audience: false,
  opensAt: false,
  window: false,
  rules: false,
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const toInput = (iso: string) => (iso ? (toLocalWallClock(iso) as ISODateTimeString) : undefined);

/** Every setting the server keeps for a round, and nothing it would ignore. */
export function RoundSettingsFields({
  form,
  onChange,
  problems,
  locks,
  totalPoints,
  hasStatements,
  exam,
  knownClasses,
  knownStudents,
  isRoundClosed = false,
}: {
  form: RoundForm;
  onChange: (next: Partial<RoundForm>) => void;
  problems: FormProblems;
  locks: RoundLocks;
  totalPoints: number;
  /** The exam has a set of true/false statements, whose marking the teacher chooses. */
  hasStatements: boolean;
  /** The exam picker, on the screen that creates a round. */
  exam?: ReactNode;
  knownClasses?: AudienceProps["knownClasses"];
  knownStudents?: AudienceProps["knownStudents"];
  /** A closed round holds nothing back any more. */
  isRoundClosed?: boolean;
}) {
  const t = useTranslations("examRounds"),
    readOnly = locks.isReadOnly;
  const status = (field: RoundField) => {
    const code = problems[field];
    return code ? { type: ERROR, message: t(`problems.${code}`) } : undefined;
  };
  // An empty pick reads as "nothing typed" in the generic words, so it gets its own.
  const audienceError = problems.classIds
    ? t(isEmptyPick(problems.classIds) ? "form.pickClasses" : `problems.${problems.classIds}`)
    : problems.studentIds
      ? t(isEmptyPick(problems.studentIds) ? "form.pickStudents" : `problems.${problems.studentIds}`)
      : undefined;
  const usesThreshold = RELEASE_CHANNELS.some((channel) => form.release[channel] === RELEASE_RULES.THRESHOLD);
  // Said under a rule that will not do what its words say while the exam runs.
  const heldNote = (channel: ReleaseChannel) => {
    const chosen = form.release[channel];
    const real = effectiveRelease(chosen, channel, { mode: form.mode, isClosed: isRoundClosed });
    return real === chosen ? undefined : t("form.heldInExam", { rule: t(`release.${real}`) });
  };
  const time = (key: "opensAt" | "closesAt" | "dueAt", isDisabled: boolean) => (
    <DateTimeInput
      label={t(`form.${key}`)}
      value={toInput(form[key])}
      hasClear
      isDisabled={readOnly || isDisabled}
      status={status(key)}
      onChange={(value) => onChange({ [key]: value ? toApiDateTime(value) : "" })}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Section title={t("form.sections.general")}>
        {exam}
        <TextInput
          label={t("form.name")}
          value={form.name}
          isDisabled={readOnly}
          status={status(FORM_FIELDS.NAME)}
          onChange={(name) => onChange({ name })}
        />
        <RadioList
          label={t("form.mode")}
          value={form.mode}
          isDisabled={readOnly || locks.rules}
          onChange={(value) => {
            const mode = Object.values(ROUND_MODES).find((item) => item === value);
            if (mode) onChange(modePreset(mode));
          }}
        >
          {Object.values(ROUND_MODES).map((mode) => (
            <RadioListItem
              key={mode}
              value={mode}
              label={t(`modes.${mode}`)}
              description={t(`modeNotes.${mode}`)}
            />
          ))}
        </RadioList>
      </Section>

      <Section title={t("form.sections.audience")}>
        <RoundAudienceFields
          form={form}
          onChange={onChange}
          isDisabled={readOnly || locks.audience}
          error={audienceError}
          knownClasses={knownClasses}
          knownStudents={knownStudents}
        />
      </Section>

      <Section title={t("form.sections.timing")}>
        <p className="text-sm text-fg-muted">{t("form.windowNote")}</p>
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          {time(FORM_FIELDS.OPENS_AT, locks.opensAt)}
          {time(FORM_FIELDS.CLOSES_AT, locks.window)}
          {time(FORM_FIELDS.DUE_AT, locks.window)}
          {form.dueAt ? (
            <Selector
              label={t("form.latePolicy")}
              value={form.latePolicy}
              isDisabled={readOnly || locks.rules}
              onChange={(value) => {
                const latePolicy = Object.values(LATE_POLICIES).find((item) => item === value);
                if (latePolicy) onChange({ latePolicy });
              }}
              options={Object.values(LATE_POLICIES).map((value) => ({
                value,
                label: t(`latePolicies.${value}`),
              }))}
            />
          ) : null}
        </div>
        <p className="text-xs text-fg-muted">{t("common.yourZone", { zone: viewerTimeZone() })}</p>
      </Section>

      <Section title={t("form.sections.rules")}>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <NumberInput
            label={t("form.duration")}
            description={t("form.durationNote")}
            value={form.durationMinutes}
            min={1}
            max={ROUND_LIMITS.DURATION}
            isIntegerOnly
            hasClear
            isDisabled={readOnly || locks.rules}
            status={status(FORM_FIELDS.DURATION)}
            onChange={(durationMinutes: number | null) => onChange({ durationMinutes })}
          />
          <NumberInput
            label={t("form.attempts")}
            description={t("form.durationNote")}
            value={form.maxAttempts}
            min={1}
            max={ROUND_LIMITS.ATTEMPTS}
            isIntegerOnly
            hasClear
            isDisabled={readOnly || locks.rules}
            status={status(FORM_FIELDS.ATTEMPTS)}
            onChange={(maxAttempts: number | null) => onChange({ maxAttempts })}
          />
        </div>
        <CheckboxInput
          label={t("form.shuffleQuestions")}
          value={form.shuffleQuestions}
          isDisabled={readOnly}
          onChange={(shuffleQuestions) => onChange({ shuffleQuestions })}
        />
        <CheckboxInput
          label={t("form.shuffleOptions")}
          value={form.shuffleOptions}
          isDisabled={readOnly}
          onChange={(shuffleOptions) => onChange({ shuffleOptions })}
        />
        <CheckboxInput
          label={t("form.requireFullScreen")}
          value={form.requireFullScreen}
          isDisabled={readOnly || locks.rules}
          onChange={(requireFullScreen) => onChange({ requireFullScreen })}
        />
        <CheckboxInput
          label={t("form.limitLeaves")}
          value={form.leaveLimit !== null}
          isDisabled={readOnly || locks.rules}
          onChange={(isOn) => onChange({ leaveLimit: leaveLimitFor(isOn) })}
        />
        {form.leaveLimit !== null ? (
          <NumberInput
            label={t("form.leaveLimit")}
            value={form.leaveLimit}
            min={1}
            max={ROUND_LIMITS.LEAVES}
            isIntegerOnly
            isDisabled={readOnly || locks.rules}
            status={status(FORM_FIELDS.LEAVE_LIMIT)}
            onChange={(value) => onChange({ leaveLimit: value ?? DEFAULT_LEAVE_LIMIT })}
          />
        ) : null}
      </Section>

      <Section title={t("form.sections.release")}>
        {hasStatements ? (
          <StatementScoringField
            value={form.statementScoring}
            isDisabled={readOnly || locks.rules}
            onChange={(statementScoring) => onChange({ statementScoring })}
          />
        ) : null}
        <ReleaseAtHandInField
          value={form.releaseAtHandIn}
          isDisabled={readOnly}
          onChange={(releaseAtHandIn) => onChange({ releaseAtHandIn })}
        />
        <p className="text-sm text-fg-muted">{t("form.releaseNote")}</p>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {RELEASE_CHANNELS.map((channel) => (
            <Selector
              key={channel}
              label={t(`channels.${channel}`)}
              description={heldNote(channel)}
              value={form.release[channel]}
              isDisabled={readOnly}
              onChange={(value) => {
                const rule = Object.values(RELEASE_RULES).find((item) => item === value);
                if (rule) onChange({ release: { ...form.release, [channel]: rule } });
              }}
              options={Object.values(RELEASE_RULES).map((value) => ({ value, label: t(`release.${value}`) }))}
            />
          ))}
        </div>
        {usesThreshold ? (
          <NumberInput
            label={t("form.threshold", { max: totalPoints })}
            value={form.threshold}
            min={0}
            max={totalPoints}
            isDisabled={readOnly}
            status={status(FORM_FIELDS.THRESHOLD)}
            onChange={(threshold) => onChange({ threshold: threshold ?? 0 })}
          />
        ) : null}
        <CheckboxInput
          label={t("form.hideIncorrect")}
          value={form.hideIncorrectAnswers}
          isDisabled={readOnly}
          onChange={(hideIncorrectAnswers) => onChange({ hideIncorrectAnswers })}
        />
      </Section>

      <Section title={t("form.sections.text")}>
        <InstructorRichTextField
          id="round-instructions"
          size="sm"
          label={t("form.instructions")}
          value={form.instructions}
          isReadOnly={readOnly}
          onChange={(instructions) => onChange({ instructions })}
        />
        <InstructorRichTextField
          id="round-notice"
          size="sm"
          label={t("form.notice")}
          value={form.notice}
          isReadOnly={readOnly}
          onChange={(notice) => onChange({ notice })}
        />
        <TextInput
          label={t("form.paperHeader")}
          value={form.paperHeader}
          isDisabled={readOnly}
          status={status(FORM_FIELDS.PAPER_HEADER)}
          onChange={(paperHeader) => onChange({ paperHeader })}
        />
      </Section>
    </div>
  );
}
