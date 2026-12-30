"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useCreateRound } from "@/entities/examRounds/examRounds.queries";
import {
  emptyRoundForm,
  problemsOf,
  requestOfForm,
  type RoundForm,
} from "@/entities/examRounds/examRounds.form";
import { hasStatementGroup } from "@/entities/questionBank/questionBank.mappers";
import { useExam, useExams } from "@/entities/questionBank/questionBank.queries";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { useRouter } from "@/i18n/navigation";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ArrowLeft } from "@/ui/icons/lucide";
import { NO_LOCKS, RoundSettingsFields } from "./RoundSettingsFields";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { useRoundErrorText } from "./useRoundErrorText";

const KEY_SCOPE = "exam-round:create";

/** Gives an exam to classes or chosen students, now or later, or keeps it as a draft. */
export function LiveAssignPage({ assessmentId, classId }: { assessmentId?: string; classId?: string }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const exams = useExams();
  useAllPages(exams);
  const list = exams.data?.pages.flatMap((page) => page.items) ?? [];
  const [picked, setPicked] = useState(assessmentId ?? "");
  const examId = picked || list[0]?.id || "";

  if (exams.isError && !exams.data)
    return (
      <ErrorState
        title={t("common.loadFailed")}
        description={errorText(exams.error)}
        retryLabel={t("common.retry")}
        onRetry={() => void exams.refetch()}
      />
    );
  if (exams.isPending)
    return (
      <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-4">
        <Skeleton height={64} />
        <Skeleton height={240} />
      </div>
    );
  if (!examId)
    return (
      <>
        {/* The empty state has a title of its own, which is not the page's name. */}
        <h1 className="sr-only">{t("form.title")}</h1>
        <EmptyState
          title={t("form.noExams")}
          description={t("form.noExamsNote")}
          actions={
            <Button
              variant="primary"
              label={t("form.compose")}
              href={STUDIO_ROUTES.studioAssessmentFromText}
            />
          }
        />
      </>
    );
  return (
    <AssignForm
      examId={examId}
      classId={classId}
      exams={list.map((item) => ({ value: item.id, label: item.title }))}
      onExam={setPicked}
    />
  );
}

function AssignForm({
  examId,
  classId,
  exams,
  onExam,
}: {
  examId: string;
  classId: string | undefined;
  exams: { value: string; label: string }[];
  onExam: (id: string) => void;
}) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    router = useRouter(),
    toast = useAppToast();
  const exam = useExam(examId),
    create = useCreateRound(),
    attempt = useAttemptKey(KEY_SCOPE);
  const [form, setForm] = useState<RoundForm>(() => emptyRoundForm("", classId ? [classId] : [])),
    // Until the teacher names the round, it is called after the exam.
    [isNamed, setNamed] = useState(false),
    [isTouched, setTouched] = useState(false),
    [isChecked, setChecked] = useState(false),
    [isDone, setDone] = useState(false);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("common.back")}
        href={STUDIO_ROUTES.studioSessions}
      />
    </span>
  );

  if (exam.isError)
    return (
      <div className="space-y-4">
        {back}
        <ErrorState
          title={t("common.loadFailed")}
          description={errorText(exam.error)}
          retryLabel={t("common.retry")}
          onRetry={() => void exam.refetch()}
        />
      </div>
    );

  const current: RoundForm = isNamed ? form : { ...form, name: exam.data?.title ?? "" };
  const totalPoints = exam.data?.totalPoints ?? 0;
  const problems = isChecked ? problemsOf(current, totalPoints) : {};

  function change(next: Partial<RoundForm>) {
    setTouched(true);
    if (next.name !== undefined) setNamed(true);
    setForm({ ...current, ...next });
  }

  function send(draft: boolean) {
    setChecked(true);
    if (Object.keys(problemsOf(current, totalPoints)).length) return;
    create.mutate(
      { questionSetId: examId, draft, settings: requestOfForm(current), key: attempt.current() },
      {
        onSuccess: (round) => {
          attempt.settle(true);
          setDone(true);
          toast({ body: t(draft ? "form.drafted" : "form.assigned") });
          router.push(STUDIO_ROUTES.studioSession(round.id));
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {back}
      <TrailName name={t("form.title")} />
      <h1 className="text-2xl font-semibold">{t("form.title")}</h1>
      <UnsavedGuard isDirty={isTouched && !isDone} />
      {exam.data ? (
        <form
          className="flex min-w-0 flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            send(false);
          }}
        >
          <RoundSettingsFields
            form={current}
            onChange={change}
            problems={problems}
            locks={NO_LOCKS}
            totalPoints={totalPoints}
            hasStatements={hasStatementGroup(exam.data)}
            exam={
              <div className="space-y-1">
                <Selector
                  label={t("form.exam")}
                  placeholder={t("form.examPick")}
                  value={examId}
                  options={
                    exams.some((item) => item.value === examId)
                      ? exams
                      : [{ value: examId, label: exam.data.title }, ...exams]
                  }
                  onChange={onExam}
                />
                <p className="text-xs text-fg-muted">
                  {t("common.paper", { count: exam.data.questionCount ?? 0, points: totalPoints })}
                </p>
              </div>
            }
          />
          {create.isError ? (
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {errorText(create.error)}
            </p>
          ) : null}
          {Object.keys(problems).length ? (
            <p role="alert" className="text-sm text-danger">
              {t("form.fix")}
            </p>
          ) : null}
          <div className="sticky bottom-0 z-sticky flex min-w-0 flex-wrap items-center gap-2 border-t border-border bg-surface py-3">
            <Button type="submit" variant="primary" label={t("form.assign")} isLoading={create.isPending} />
            <Button
              variant="secondary"
              label={t("form.saveDraft")}
              isDisabled={create.isPending}
              onClick={() => send(true)}
            />
          </div>
        </form>
      ) : (
        <Skeleton height={320} />
      )}
    </div>
  );
}
