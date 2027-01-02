"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { insertQuestions, setQuestionPoints, splitPoints } from "@/entities/learning/examText/examText.edits";
import { sampleQuestionCheck } from "@/entities/learning/examText/examText.sample";
import type {
  ExamBankEntry,
  ExamDraft,
  ExamInfo,
  ExamQuestion,
} from "@/entities/learning/examText/examText.types";
import {
  ExamTextWorkspace,
  type ExamWorkspaceHandle,
} from "@/features/learning/shared/examText/ExamTextWorkspace";
import { useExamText } from "@/features/learning/shared/examText/useExamText";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { Info, Library, SlidersHorizontal } from "@/ui/icons/lucide";
import { ExamBankDialog } from "./ExamBankDialog";
import { ExamInfoDialog, ExamPointsDialog } from "./ExamSettingsDialogs";
import { EXAM_DIALOGS, type ExamDialog } from "./examStudio.constants";

const DEFAULT_INFO: ExamInfo = { durationMinutes: 45, attempts: 1, subject: "" };

export type ExamSummaryProps = {
  title: string;
  draft: ExamDraft;
  info: ExamInfo;
  onReveal: (line: number) => void;
  onSaved: (message: string) => void;
  onClose: () => void;
};

export type ExamBuilderSource = {
  /** An exam to open instead of an empty page. */
  initialExam?: { title: string; subject: string; text: string };
  /** The bank of the saved exam this text came from. */
  bankId?: string;
  /** Where "back" and "cancel" return to when the text came from a saved exam. */
  returnHref?: string;
};

export type ExamBankSlotProps = {
  usedPrompts: ReadonlySet<string>;
  onInsert: (questions: ExamQuestion[]) => void;
  onClose: () => void;
};

type ExamTextBuilderProps = ExamBuilderSource & {
  /** Whether saving makes the next version of the exam that was opened. */
  revising?: boolean;
  /** Which draft pasted pictures belong to. */
  draftScope?: string;
  /** Saving goes to the server, so what only the sample data can keep is left out. */
  isServerBacked?: boolean;
  bankQuestions: ExamBankEntry[];
  /** A bank picker of the page's own, over questions this builder does not hold. */
  renderBank?: (props: ExamBankSlotProps) => React.ReactNode;
  /** Questions the exam has beyond its text, and whether the page changed them. */
  extraCount?: number;
  hasExtraChanges?: boolean;
  renderSummary: (props: ExamSummaryProps) => React.ReactNode;
};

/** The caller's save dialog, as an element so the editor's handlers reach it as props. */
function SummarySlot({
  render,
  ...props
}: ExamSummaryProps & { render: (props: ExamSummaryProps) => React.ReactNode }) {
  return render(props);
}

function BankSlot({
  render,
  ...props
}: ExamBankSlotProps & { render: (props: ExamBankSlotProps) => React.ReactNode }) {
  return render(props);
}

/** The teacher's exam writer: the shared workspace plus points, details, the question bank and saving as an exam. */
export function ExamTextBuilder({
  initialExam,
  bankId,
  returnHref = STUDIO_ROUTES.studioAssessments,
  revising,
  draftScope,
  isServerBacked = false,
  bankQuestions,
  renderBank,
  extraCount = 0,
  hasExtraChanges = false,
  renderSummary,
}: ExamTextBuilderProps) {
  const t = useTranslations("examBuilder");
  const feedback = useMutationFeedback<string>({
    success: (message) => message,
    errorMessage: (message) => (typeof message === "string" ? message : t("toasts.unreadable")),
  });
  const notify = (message: string) => feedback.onSuccess(message);
  // The bank's first unused question of the same type.
  const bankSwap = (question: ExamQuestion, used: ReadonlySet<string>) =>
    bankQuestions.find((entry) => entry.question.type === question.type && !used.has(entry.question.prompt))
      ?.question;
  const exam = useExamText(initialExam);
  const { text, setText, title, draft } = exam;
  const [info, setInfo] = useState<ExamInfo>(
    initialExam ? { ...DEFAULT_INFO, subject: initialExam.subject } : DEFAULT_INFO,
  );
  const [opened] = useState(() => ({ text: exam.text, title: exam.title, subject: info.subject }));
  const isDirty =
    hasExtraChanges || text !== opened.text || title !== opened.title || info.subject !== opened.subject;
  const [dialog, setDialog] = useState<ExamDialog | null>(null);
  const workspace = useRef<ExamWorkspaceHandle>(null);
  const insert = (questions: ExamQuestion[]) => {
    setText(
      insertQuestions(text, questions, workspace.current?.activeQuestion() ?? draft.questions.at(-1) ?? null),
    );
    setDialog(null);
    if (questions.length) notify(t("bankDialog.inserted", { count: questions.length }));
  };
  const usedPrompts = new Set(draft.questions.map((question) => question.prompt));
  const reveal = (line: number) => {
    setDialog(null);
    workspace.current?.reveal(line);
  };

  return (
    <ExamTextWorkspace
      exam={exam}
      handleRef={workspace}
      draftScope={draftScope}
      backHref={returnHref}
      backLabel={returnHref === STUDIO_ROUTES.studioAssessments ? t("back") : t("backToExam")}
      trailName={revising && initialExam ? initialExam.title : t("title")}
      titlePlaceholder={t("titlePlaceholder")}
      swapFor={bankSwap}
      hasPractice={!isServerBacked}
      checkQuestion={isServerBacked ? undefined : sampleQuestionCheck}
      issuesBlockSaving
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
            isDisabled={!draft.questions.length && !extraCount}
            onClick={() => setDialog(EXAM_DIALOGS.SUMMARY)}
          />
        </>
      }
    >
      <UnsavedGuard isDirty={isDirty} />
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
          hasRunSettings={!isServerBacked}
          onClose={() => setDialog(null)}
          onSave={(next) => {
            setInfo(next);
            setDialog(null);
            notify(t("infoDialog.saved"));
          }}
        />
      ) : null}
      {dialog === EXAM_DIALOGS.BANK ? (
        renderBank ? (
          <BankSlot
            render={renderBank}
            usedPrompts={usedPrompts}
            onInsert={insert}
            onClose={() => setDialog(null)}
          />
        ) : (
          <ExamBankDialog
            all={bankQuestions}
            usedPrompts={usedPrompts}
            defaultBankId={bankId}
            onClose={() => setDialog(null)}
            onInsert={(entries) => insert(entries.map((entry) => entry.question))}
          />
        )
      ) : null}
      {dialog === EXAM_DIALOGS.SUMMARY ? (
        <SummarySlot
          render={renderSummary}
          title={title || t("titlePlaceholder")}
          draft={draft}
          info={info}
          onReveal={reveal}
          onClose={() => setDialog(null)}
          onSaved={(message) => {
            setDialog(null);
            notify(message);
          }}
        />
      ) : null}
    </ExamTextWorkspace>
  );
}
