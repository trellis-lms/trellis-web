"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { streakDays } from "@/entities/learning/review/review.selectors";
import { SELF_STUDY_ID_PREFIX } from "@/entities/learning/selfStudy/selfStudy.constants";
import { identifyQuestions } from "@/entities/learning/selfStudy/selfStudy.questions";
import { findSelfStudySet, selfStudyProgress } from "@/entities/learning/selfStudy/selfStudy.selectors";
import type { SelfStudySet } from "@/entities/learning/selfStudy/selfStudy.types";
import { EXAM_GAMES, type ExamGame } from "@/features/learning/shared/examText/examBuilder.constants";
import {
  ExamTextWorkspace,
  type ExamPractice,
  type ExamWorkspaceHandle,
} from "@/features/learning/shared/examText/ExamTextWorkspace";
import { useExamText } from "@/features/learning/shared/examText/useExamText";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useRouter } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { viewerTimeZone } from "@/shared/lib/viewerTimeZone";
import { ArrowLeft, Save, Trash2 } from "@/ui/icons/lucide";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { PracticeBanner } from "./PracticeBanner";
import { QuestionMap } from "./QuestionMap";

/** Racing and spaced review; a student alone has no class to host a live round for. */
const SELF_STUDY_GAMES: readonly ExamGame[] = [EXAM_GAMES.TIME_ATTACK, EXAM_GAMES.SPACED];

const newClientId = () => `${SELF_STUDY_ID_PREFIX}-${crypto.randomUUID()}`;

/** A student's own set: written in the same editor teachers use, practised alone, seen by nobody else. */
export function PracticeEditor({ setId }: { setId?: string }) {
  const t = useTranslations("selfStudy");
  const preview = useOptionalInstructorPreview();
  if (!preview)
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      </div>
    );
  const learnerId = learnerMemberId(preview.learnerIdentity.id);
  const set = setId ? findSelfStudySet(preview.model, learnerId, setId) : undefined;
  if (setId && !set)
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <EmptyState
          title={t("editor.notFound")}
          description={t("editor.notFoundNote")}
          actions={
            <Button
              variant="secondary"
              label={t("editor.backToList")}
              icon={<Icon icon={ArrowLeft} size="sm" />}
              href={LEARNING_ROUTES.practice}
            />
          }
        />
      </div>
    );
  return <PracticeWorkspace key={set?.id ?? ""} preview={preview} learnerId={learnerId} set={set} />;
}

function PracticeWorkspace({
  preview,
  learnerId,
  set,
}: {
  preview: InstructorContextValue;
  learnerId: string;
  set: SelfStudySet | undefined;
}) {
  const t = useTranslations("selfStudy");
  const toast = useAppToast();
  const router = useRouter();
  const exam = useExamText(set);
  const workspace = useRef<ExamWorkspaceHandle>(null);
  // A new set takes its id now, so saving twice (a double click, a retry) still makes one set.
  const [clientId] = useState(newClientId);
  const [isDeleting, setDeleting] = useState(false);
  const isDirty = set ? exam.text !== set.text || exam.title !== set.title : exam.draft.questions.length > 0;

  function save() {
    const result = preview.saveSelfStudySet({
      setId: set?.id,
      clientSetId: set?.id ?? clientId,
      title: exam.title.trim() || t("editor.titlePlaceholder"),
      subject: set?.subject ?? "",
      text: exam.text,
    });
    if (!result.ok) return toast({ body: t("editor.saveFailed"), tone: TOAST_TONES.ERROR });
    toast({ body: t(set ? "editor.saved" : "editor.created") });
    if (!set) router.replace(LEARNING_ROUTES.practiceSet(clientId));
  }

  function remove() {
    if (!set) return;
    const result = preview.deleteSelfStudySet(set.id);
    if (!result.ok) return toast({ body: t("editor.saveFailed"), tone: TOAST_TONES.ERROR });
    toast({ body: t("editor.deleted") });
    router.replace(LEARNING_ROUTES.practice);
  }

  // An unsaved or edited question has no practice yet, so it reads as not practised.
  const questions = identifyQuestions(
    exam.draft.questions,
    set?.questions ?? [],
    (index) => `unsaved-${index}`,
  );

  function record({ score, outcomes }: ExamPractice) {
    // Practice before the first save has nowhere to be kept; the panel says so.
    if (!set) return;
    // A question edited since the last save has no saved id yet, and starts over when it is saved.
    const known = outcomes.flatMap(({ key, isKnown }) => {
      const at = exam.draft.questions.findIndex((question) => question.key === key);
      const questionId = questions[at]?.id;
      return questionId && set.questions.some((item) => item.id === questionId)
        ? [{ questionId, isKnown }]
        : [];
    });
    if (score === null && !known.length) return;
    preview.recordSelfStudyRun({ clientRunId: crypto.randomUUID(), setId: set.id, score, outcomes: known });
  }

  const progress = selfStudyProgress(preview.model, learnerId, set?.id ?? "", questions);
  const streak = streakDays(preview.model, learnerId, preview.classNow, viewerTimeZone());

  return (
    <ExamTextWorkspace
      exam={exam}
      handleRef={workspace}
      backHref={LEARNING_ROUTES.practice}
      backLabel={t("editor.back")}
      trailName={set?.title ?? t("editor.trailNew")}
      titlePlaceholder={t("editor.titlePlaceholder")}
      games={SELF_STUDY_GAMES}
      hasRewards={false}
      hasPoints={false}
      bestScore={progress.best}
      onPractice={record}
      gamesLead={<PracticeBanner progress={progress} streak={streak} isSaved={Boolean(set)} />}
      gamesAside={
        <QuestionMap progress={progress} onPractise={(chosen) => workspace.current?.practise(chosen)} />
      }
      actions={
        <>
          {set ? (
            <Button
              variant="ghost"
              size="sm"
              label={t("editor.delete")}
              icon={<Icon icon={Trash2} size="sm" />}
              onClick={() => setDeleting(true)}
            />
          ) : null}
          <Button
            variant="primary"
            size="sm"
            label={t("editor.save")}
            icon={<Icon icon={Save} size="sm" />}
            isDisabled={!isDirty || !exam.draft.questions.length}
            onClick={save}
          />
        </>
      }
    >
      <AlertDialog
        isOpen={isDeleting}
        onOpenChange={setDeleting}
        title={t("editor.deleteTitle")}
        description={t("editor.deleteNote")}
        actionLabel={t("editor.deleteConfirm")}
        cancelLabel={t("editor.cancel")}
        onAction={remove}
      />
    </ExamTextWorkspace>
  );
}
