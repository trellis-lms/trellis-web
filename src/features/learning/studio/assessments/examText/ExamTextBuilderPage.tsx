"use client";

import { useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { insertQuestions, setQuestionPoints, splitPoints } from "@/entities/learning/examText/examText.edits";
import { EXAM_KEYWORD_SETS } from "@/entities/learning/examText/examText.constants";
import { ownBankEntries } from "@/entities/learning/examText/examText.ownBank";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ExamInfo, ExamKeywordLocale, ExamQuestion } from "@/entities/learning/examText/examText.types";
import {
  ExamTextWorkspace,
  type ExamWorkspaceHandle,
} from "@/features/learning/shared/examText/ExamTextWorkspace";
import { useExamText } from "@/features/learning/shared/examText/useExamText";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { Info, Library, SlidersHorizontal } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ExamBankDialog } from "./ExamBankDialog";
import { ExamInfoDialog, ExamPointsDialog } from "./ExamSettingsDialogs";
import { ExamSummaryDialog, type SavedExam } from "./ExamSummaryDialog";
import { EXAM_DIALOGS, type ExamDialog } from "./examStudio.constants";

const DEFAULT_INFO: ExamInfo = { durationMinutes: 45, attempts: 1, subject: "" };

type ExamTextBuilderProps = {
  /** A sample exam to open instead of an empty page, so its review games are one click away. */
  initialExam?: { title: string; subject: string; text: string };
  /** The saved exam this text revises: saving then makes its next version instead of a new exam. */
  revising?: SavedExam;
  /** The bank of the saved exam this text came from. */
  bankId?: string;
  /** Where "back" and "cancel" return to when the text came from a saved exam. */
  returnHref?: string;
};

/** The teacher's exam writer: the shared workspace plus points, details, the question bank and saving as an exam. */
export function ExamTextBuilderPage({
  initialExam,
  revising,
  bankId,
  returnHref = STUDIO_ROUTES.studioAssessments,
}: ExamTextBuilderProps) {
  const t = useTranslations("examBuilder");
  const feedback = useMutationFeedback<string>({
    success: (message) => message,
    errorMessage: (message) => (typeof message === "string" ? message : t("toasts.unreadable")),
  });
  const notify = (message: string) => feedback.onSuccess(message);
  const locale = useLocale();
  const preview = useInstructorPreview();
  const bankQuestions = ownBankEntries(
    preview.model,
    preview.contentActor(CONTENT_AREAS.TEACHING),
    locale in EXAM_KEYWORD_SETS ? (locale as ExamKeywordLocale) : "vi",
  );
  // The bank's first unused question of the same type.
  const bankSwap = (question: ExamQuestion, used: ReadonlySet<string>) =>
    bankQuestions.find((entry) => entry.question.type === question.type && !used.has(entry.question.prompt))
      ?.question;
  const exam = useExamText(initialExam);
  const { text, setText, title, draft } = exam;
  const [info, setInfo] = useState<ExamInfo>(
    initialExam ? { ...DEFAULT_INFO, subject: initialExam.subject } : DEFAULT_INFO,
  );
  const [saved, setSaved] = useState<SavedExam | null>(revising ?? null);
  const [dialog, setDialog] = useState<ExamDialog | null>(null);
  const draftId = useId();
  const workspace = useRef<ExamWorkspaceHandle>(null);
  const reveal = (line: number) => {
    setDialog(null);
    workspace.current?.reveal(line);
  };

  return (
    <ExamTextWorkspace
      exam={exam}
      handleRef={workspace}
      backHref={returnHref}
      backLabel={returnHref === STUDIO_ROUTES.studioAssessments ? t("back") : t("backToExam")}
      trailName={revising && initialExam ? initialExam.title : t("title")}
      titlePlaceholder={t("titlePlaceholder")}
      swapFor={bankSwap}
      tools={
        <>
          <Button
            size="sm"
            variant="ghost"
            label={t("toolbar.points")}
            icon={<Icon icon={SlidersHorizontal} size="sm" />}
            isDisabled={!draft.questions.length}
            onClick={() => setDialog(EXAM_DIALOGS.POINTS)}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("toolbar.info")}
            icon={<Icon icon={Info} size="sm" />}
            onClick={() => setDialog(EXAM_DIALOGS.INFO)}
          />
          <Button
            size="sm"
            variant="ghost"
            label={t("toolbar.bank")}
            icon={<Icon icon={Library} size="sm" />}
            onClick={() => setDialog(EXAM_DIALOGS.BANK)}
          />
        </>
      }
      actions={
        <>
          <Button variant="secondary" size="sm" label={t("cancel")} href={returnHref} />
          <Button
            variant="primary"
            size="sm"
            label={t("continue")}
            isDisabled={!draft.questions.length}
            onClick={() => setDialog(EXAM_DIALOGS.SUMMARY)}
          />
        </>
      }
    >
      {dialog === EXAM_DIALOGS.POINTS ? (
        <ExamPointsDialog
          draft={draft}
          onClose={() => setDialog(null)}
          onApply={(total, mode) => {
            setText(setQuestionPoints(text, draft, splitPoints(draft, total, mode)));
            setDialog(null);
            notify(t("pointsDialog.done", { total, count: draft.questions.length }));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.INFO ? (
        <ExamInfoDialog
          info={info}
          onClose={() => setDialog(null)}
          onSave={(next) => {
            setInfo(next);
            setDialog(null);
            notify(t("infoDialog.saved"));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.BANK ? (
        <ExamBankDialog
          all={bankQuestions}
          usedPrompts={new Set(draft.questions.map((question) => question.prompt))}
          defaultBankId={bankId ?? preview.selectedBanks[CONTENT_AREAS.TEACHING]}
          onClose={() => setDialog(null)}
          onInsert={(entries) => {
            setText(
              insertQuestions(
                text,
                entries.map((entry) => entry.question),
                workspace.current?.activeQuestion() ?? draft.questions.at(-1) ?? null,
              ),
            );
            setDialog(null);
            notify(t("bankDialog.inserted", { count: entries.length }));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.SUMMARY ? (
        <ExamSummaryDialog
          title={title || t("titlePlaceholder")}
          draft={draft}
          info={info}
          draftId={draftId}
          saved={saved}
          onReveal={reveal}
          onClose={() => setDialog(null)}
          onSaved={(next, message) => {
            setSaved(next);
            setDialog(null);
            notify(message);
          }}
        />
      ) : null}
    </ExamTextWorkspace>
  );
}
