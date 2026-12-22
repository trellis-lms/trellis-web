"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Banner } from "@astryxdesign/core/Banner";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ArrowLeft } from "@/ui/icons/lucide";
import { examRevisionToText } from "@/entities/learning/examText/examText.fromExam";
import { EXAM_KEYWORD_SETS } from "@/entities/learning/examText/examText.constants";
import type { ExamKeywordLocale } from "@/entities/learning/examText/examText.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ExamTextBuilderPage } from "./ExamTextBuilderPage";
import { EXAM_FROM_SAVED, type ExamFromSavedMode } from "./examStudio.constants";

const SKIPPED_STATUS = "warning";

const keywordsFor = (locale: string): ExamKeywordLocale =>
  locale in EXAM_KEYWORD_SETS ? (locale as ExamKeywordLocale) : "vi";

/**
 * Opens a saved exam in the text editor. Revising saves the exam's next version; copying starts a
 * new exam from its questions, which leaves the original and its rounds as they are.
 */
export function ExamFromSavedBuilder({ examId, mode }: { examId: string; mode: ExamFromSavedMode }) {
  const t = useTranslations("examBuilder.fromSaved");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const exam = preview.model.standaloneAssessments.find(
    (item) => item.id === examId && item.ownerId === preview.userId,
  );
  const revision = exam?.revisions.at(-1);
  if (!exam || !revision)
    return (
      <EmptyState
        title={t("notFound")}
        actions={
          <Button
            variant="secondary"
            icon={<Icon icon={ArrowLeft} size="sm" />}
            label={t("back")}
            href={STUDIO_ROUTES.studioAssessments}
          />
        }
      />
    );
  const bank = preview.model.questionBanks.find((item) => item.id === revision.bankId);
  const { text, skipped } = examRevisionToText(
    preview.model,
    revision.questionRevisionIds,
    revision.pointUnits,
    keywordsFor(locale),
  );
  const revise = mode === EXAM_FROM_SAVED.REVISE;
  return (
    <>
      {skipped ? <Banner status={SKIPPED_STATUS} title={t("skipped", { count: skipped })} /> : null}
      <ExamTextBuilderPage
        key={`${exam.id}:${exam.revision}:${mode}`}
        initialExam={{
          title: revise ? revision.title : t("copyTitle", { title: revision.title }),
          subject: bank?.subject ?? "",
          text,
        }}
        returnHref={STUDIO_ROUTES.studioExam(exam.id)}
        bankId={revision.bankId}
        revising={revise ? { assessmentId: exam.id, revision: exam.revision } : undefined}
      />
    </>
  );
}
