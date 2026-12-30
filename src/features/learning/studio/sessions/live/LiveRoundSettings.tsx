"use client";
import { isRoundClosed } from "@/entities/examRounds/examRounds.release";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import {
  PARTICIPANT_ENTRIES,
  PARTICIPANT_PAGE_MAX,
  ROUND_AUDIENCES,
  ROUND_ERROR_CODES,
  ROUND_LIMITS,
  ROUND_STATES,
} from "@/entities/examRounds/examRounds.constants";
import {
  formOfSettings,
  problemsOf,
  requestOfForm,
  type RoundForm,
} from "@/entities/examRounds/examRounds.form";
import { useRoundParticipants, useUpdateRound } from "@/entities/examRounds/examRounds.queries";
import { hasStatementGroup } from "@/entities/questionBank/questionBank.mappers";
import { useExam } from "@/entities/questionBank/questionBank.queries";
import type { RoundView } from "@/entities/examRounds/examRounds.types";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { ApiError } from "@/shared/api/apiError";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { isEqual } from "@/shared/lib/isEqual";
import { RoundSettingsFields, type RoundLocks } from "./RoundSettingsFields";
import { useRoundErrorText } from "./useRoundErrorText";

const ERROR = "error" as const;

function locksOf(round: RoundView): RoundLocks {
  const { state } = round;
  const isStarted = (round.startedCount ?? 0) > 0;
  const isOpened = state === ROUND_STATES.OPEN || state === ROUND_STATES.CLOSED;
  return {
    isReadOnly: state === ROUND_STATES.CANCELLED || state === ROUND_STATES.ARCHIVED,
    audience: isOpened || isStarted,
    opensAt: isOpened || isStarted,
    window: state === ROUND_STATES.CLOSED || isStarted,
    rules: isStarted,
  };
}

/** Edits a round in place. The form is a snapshot: a background refresh never replaces what is typed. */
export function LiveRoundSettings({ round }: { round: RoundView }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const [base, setBase] = useState(round),
    [form, setForm] = useState<RoundForm>(() => formOfSettings(round.settings)),
    [reason, setReason] = useState(""),
    [isChecked, setChecked] = useState(false);
  const update = useUpdateRound();
  // Only the chosen students show by name, and the form lists all of them.
  const chosen = useRoundParticipants(
    round.id,
    { entry: PARTICIPANT_ENTRIES.AUDIENCE },
    { pageSize: PARTICIPANT_PAGE_MAX, enabled: round.settings.audience === ROUND_AUDIENCES.STUDENTS },
  );
  useAllPages(chosen);
  const knownStudents = new Map(
    chosen.data?.pages.flatMap((page) =>
      page.items.flatMap(({ studentId, name }) => (studentId ? [[studentId, name] as const] : [])),
    ),
  );
  const exam = useExam(round.exam.questionSetId, round.exam.revision);
  const isDirty = !isEqual(form, formOfSettings(base.settings));
  const isStale = ApiError.is(update.error, ROUND_ERROR_CODES.VERSION_MISMATCH);
  // With nothing typed there is nothing to lose, so the newest version shows.
  if (!isDirty && round.version !== base.version) {
    setBase(round);
    setForm(formOfSettings(round.settings));
  }
  const locks = locksOf(base);
  const isOpenWithoutTimes = base.state === ROUND_STATES.OPEN && !base.settings.opensAt;
  const needsReason = (base.startedCount ?? 0) > 0;
  const problems = isChecked ? problemsOf(form, base.exam.totalPoints, new Date(), isOpenWithoutTimes) : {};

  // Why something cannot change, said once for the whole form.
  const lockNote = locks.isReadOnly
    ? "form.readOnly"
    : locks.rules
      ? "form.lockedStarted"
      : base.state === ROUND_STATES.CLOSED
        ? "form.lockedClosed"
        : locks.audience
          ? "form.lockedOpened"
          : undefined;
  const notes = [
    ...(lockNote ? [t(lockNote)] : []),
    // A closed round that nobody started has both its times and its takers fixed.
    ...(lockNote === "form.lockedClosed" && locks.audience ? [t("form.lockedOpened")] : []),
    ...(isOpenWithoutTimes ? [t("form.noWindowOpen")] : []),
  ];

  function take(next: RoundView) {
    setBase(next);
    setForm(formOfSettings(next.settings));
    setReason("");
    setChecked(false);
    update.reset();
  }

  function save() {
    setChecked(true);
    if (
      Object.keys(problemsOf(form, base.exam.totalPoints, new Date(), isOpenWithoutTimes)).length ||
      (needsReason && !reason.trim())
    )
      return;
    update.mutate(
      {
        id: base.id,
        version: base.version ?? 0,
        settings: requestOfForm(form, new Date(), isOpenWithoutTimes),
        reason: reason.trim() || undefined,
      },
      {
        onSuccess: (next) => {
          take(next);
          toast({ body: t("form.saved") });
        },
      },
    );
  }

  return (
    <form
      className="flex w-full min-w-0 flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <UnsavedGuard isDirty={isDirty} />
      {notes.length ? <p className="rounded-control bg-info-subtle p-3 text-sm">{notes.join(" ")}</p> : null}
      <RoundSettingsFields
        form={form}
        onChange={(next) => setForm({ ...form, ...next })}
        problems={problems}
        locks={locks}
        isRoundClosed={isRoundClosed(base.state)}
        totalPoints={base.exam.totalPoints}
        hasStatements={exam.data ? hasStatementGroup(exam.data) : false}
        knownClasses={base.classes}
        knownStudents={knownStudents}
      />
      {needsReason && !locks.isReadOnly ? (
        <TextArea
          label={t("form.reason")}
          description={t("form.reasonNote")}
          value={reason}
          onChange={setReason}
          rows={2}
          maxLength={ROUND_LIMITS.REASON}
          width="100%"
          status={isChecked && !reason.trim() ? { type: ERROR, message: t("problems.REQUIRED") } : undefined}
        />
      ) : null}
      {isStale ? (
        <div role="alert" className="space-y-3 rounded-card border border-border bg-warning-subtle p-4">
          <p className="text-sm font-semibold">{t("form.staleTitle")}</p>
          <p className="text-sm">{t("form.staleNote")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              label={t("form.keepMine")}
              isDisabled={round.version === base.version}
              onClick={() => {
                setBase(round);
                update.reset();
              }}
            />
            <Button variant="secondary" size="sm" label={t("form.takeTheirs")} onClick={() => take(round)} />
          </div>
        </div>
      ) : update.isError ? (
        <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {errorText(update.error)}
        </p>
      ) : null}
      {Object.keys(problems).length ? (
        <p role="alert" className="text-sm text-danger">
          {t("form.fix")}
        </p>
      ) : null}
      {locks.isReadOnly ? null : (
        <div className="sticky bottom-0 z-sticky flex min-w-0 flex-wrap items-center gap-2 border-t border-border bg-surface py-3">
          <Button
            type="submit"
            variant="primary"
            label={t("form.save")}
            isDisabled={!isDirty}
            isLoading={update.isPending}
          />
        </div>
      )}
    </form>
  );
}
