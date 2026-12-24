"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { PointsProblem } from "@/entities/examPapers/examPapers.constants";
import { useGradePaper } from "@/entities/examPapers/examPapers.queries";
import type { PaperQuestion, TeacherPaper } from "@/entities/examPapers/examPapers.types";
import { needsReason, parsePoints } from "@/entities/examPapers/examPapers.utils";
import { ROUND_LIMITS } from "@/entities/examRounds/examRounds.constants";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { useRoundErrorText } from "../../sessions/live/useRoundErrorText";

const FIELD_ERROR = "error" as const;
const LOWEST_POINTS = 0;

/**
 * The score and comment of one question a person marks. A first score needs nothing else; changing
 * one asks for the reason, which the paper's history keeps.
 */
export function HandScore({
  paper,
  question,
  onSaved,
}: {
  paper: TeacherPaper;
  question: PaperQuestion;
  onSaved: () => void;
}) {
  const t = useTranslations("instructor.grading"),
    tRounds = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const grade = useGradePaper(paper.attemptId);
  const isScored = question.points !== undefined;
  const [isEditing, setIsEditing] = useState(!isScored);
  const [points, setPoints] = useState(question.points?.toString() ?? ""),
    [feedback, setFeedback] = useState(question.feedback ?? ""),
    [reason, setReason] = useState(""),
    [problem, setProblem] = useState<PointsProblem | null>(null),
    [isReasonMissing, setIsReasonMissing] = useState(false);

  function edit() {
    setPoints(question.points?.toString() ?? "");
    setFeedback(question.feedback ?? "");
    setReason("");
    setProblem(null);
    setIsReasonMissing(false);
    grade.reset();
    setIsEditing(true);
  }

  function save() {
    const parsed = parsePoints(points, question.maxPoints);
    if ("problem" in parsed) return setProblem(parsed.problem);
    setProblem(null);
    const isReasonNeeded = needsReason(question, parsed.points, feedback);
    if (isReasonNeeded && !reason.trim()) return setIsReasonMissing(true);
    setIsReasonMissing(false);
    grade.mutate(
      {
        gradeNumber: paper.gradeNumber,
        items: [
          {
            questionRevisionId: question.questionRevisionId,
            points: parsed.points,
            feedback: feedback.trim() || undefined,
          },
        ],
        reason: isReasonNeeded ? reason.trim() : undefined,
      },
      {
        onSuccess: () => {
          toast({ body: tRounds("paper.saved") });
          setIsEditing(false);
          onSaved();
        },
      },
    );
  }

  if (!isEditing || paper.voidedAt)
    return question.feedback || !paper.voidedAt ? (
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 border-t border-border pt-3">
        <p className="min-w-0 flex-1 text-sm leading-relaxed break-words whitespace-pre-wrap text-fg-muted">
          {question.feedback || tRounds("paper.noFeedback")}
        </p>
        {paper.voidedAt ? null : <Button size="sm" variant="ghost" label={t("editScore")} onClick={edit} />}
      </div>
    ) : null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="flex min-w-0 flex-col gap-3 border-t border-border pt-3"
    >
      <div className="w-full max-w-48 min-w-0">
        <TextInput
          label={t("score")}
          value={points}
          onChange={(value) => {
            setPoints(value);
            setProblem(null);
          }}
          inputMode="decimal"
          size="sm"
          description={t("scoreOutOf", { min: LOWEST_POINTS, max: question.maxPoints })}
          status={
            problem
              ? {
                  type: FIELD_ERROR,
                  message: tRounds(`paper.points.${problem}`, { maximum: question.maxPoints }),
                }
              : undefined
          }
        />
      </div>
      <TextArea
        label={t("comment")}
        value={feedback}
        onChange={setFeedback}
        rows={2}
        size="sm"
        maxLength={ROUND_LIMITS.FEEDBACK}
        width="100%"
      />
      {isScored ? (
        <TextInput
          label={t("changeReason")}
          value={reason}
          onChange={(value) => {
            setReason(value.slice(0, ROUND_LIMITS.REASON));
            setIsReasonMissing(false);
          }}
          size="sm"
          isRequired
          status={
            isReasonMissing ? { type: FIELD_ERROR, message: tRounds("paper.reasonMissing") } : undefined
          }
        />
      ) : null}
      {grade.error ? (
        <p role="alert" className="text-sm text-danger">
          {errorText(grade.error)}
        </p>
      ) : null}
      <span className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="sm"
          variant="primary"
          label={t("saveScore")}
          isLoading={grade.isPending}
        />
        {isScored ? (
          <Button
            size="sm"
            variant="ghost"
            label={tRounds("common.cancel")}
            onClick={() => setIsEditing(false)}
          />
        ) : null}
      </span>
    </form>
  );
}
