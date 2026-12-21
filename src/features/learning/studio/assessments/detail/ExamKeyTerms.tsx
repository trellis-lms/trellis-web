"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import { KEY_TERM_ACTIONS, KEY_TERM_LIMITS } from "@/entities/learning/assessment/examKeyTerms.constants";
import { keyTermErrorKey, type KeyTermErrorKey } from "@/entities/learning/assessment/examKeyTerms.selectors";
import type { ExamKeyTerm } from "@/entities/learning/assessment/examKeyTerms.types";
import { isPartOfSpeech } from "@/entities/learning/review/review.constants";
import { PenLine, Plus, Trash2 } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

const ExamKeyTermDialog = dynamic(() =>
  import("./ExamKeyTermDialog").then((module) => module.ExamKeyTermDialog),
);

/** What the open dialog edits: one existing term, or a new one. */
type Editing = { term: ExamKeyTerm | null } | null;

/**
 * The words an exam is about. They sit next to the paper, not in it: students may add them to their
 * review once their result is published, and changing them never makes a new version of the exam.
 */
export function ExamKeyTerms({ exam, canWrite }: { exam: StandaloneAssessment; canWrite: boolean }) {
  const t = useTranslations("instructor.exams.keyTerms"),
    tErrors = useTranslations("instructor.errors"),
    preview = useInstructorPreview();
  const [editing, setEditing] = useState<Editing>(null),
    [removing, setRemoving] = useState<ExamKeyTerm | null>(null),
    [failure, setFailure] = useState<KeyTermErrorKey | null>(null);
  const full = exam.keyTerms.length >= KEY_TERM_LIMITS.TERMS;
  const addButton = (
    <Button
      variant="secondary"
      size="sm"
      icon={<Icon icon={Plus} size="sm" />}
      label={t("add")}
      isDisabled={full}
      onClick={() => setEditing({ term: null })}
    />
  );

  function remove(term: ExamKeyTerm) {
    const result = preview.applyKeyTerm(
      {
        kind: KEY_TERM_ACTIONS.REMOVE,
        assessmentId: exam.id,
        termId: term.id,
        expectedRevision: term.revision,
      },
      preview.generation,
    );
    setFailure(result.ok ? null : keyTermErrorKey(result.error));
    setRemoving(null);
  }

  return (
    <section aria-label={t("title")} className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        {canWrite && exam.keyTerms.length ? addButton : null}
      </div>
      <p className="max-w-2xl text-sm text-fg-muted">{t("note")}</p>
      {failure ? (
        <p role="alert" className="text-sm text-danger">
          {tErrors(failure)}
        </p>
      ) : null}
      {exam.keyTerms.length ? (
        <>
          <p className="text-xs text-fg-muted">{t("count", { count: exam.keyTerms.length })}</p>
          <ul
            aria-label={t("listLabel")}
            className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface"
          >
            {exam.keyTerms.map((term) => (
              <li key={term.id} className="flex min-w-0 items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold break-words">{term.word}</span>
                    {term.partOfSpeech && isPartOfSpeech(term.partOfSpeech) ? (
                      <Badge variant="neutral" label={t(`pos.${term.partOfSpeech}`)} />
                    ) : null}
                  </p>
                  <p className="text-sm break-words">{term.meaning}</p>
                  {term.example ? <p className="text-sm break-words text-fg-muted">{term.example}</p> : null}
                </div>
                {canWrite ? (
                  <div className="flex shrink-0 gap-1">
                    <IconButton
                      label={t("edit", { word: term.word })}
                      icon={<Icon icon={PenLine} size="sm" />}
                      onClick={() => setEditing({ term })}
                    />
                    <IconButton
                      label={t("remove", { word: term.word })}
                      icon={<Icon icon={Trash2} size="sm" />}
                      onClick={() => setRemoving(term)}
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <EmptyState
          title={t("emptyTitle")}
          description={t("emptyNote")}
          actions={canWrite ? addButton : undefined}
        />
      )}
      {editing ? (
        <ExamKeyTermDialog exam={exam} term={editing.term} onClose={() => setEditing(null)} />
      ) : null}
      <AlertDialog
        isOpen={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title={t("removeTitle")}
        description={t("removeNote", { word: removing?.word ?? "" })}
        actionLabel={t("removeConfirm")}
        cancelLabel={t("cancel")}
        onAction={() => {
          if (removing) remove(removing);
        }}
      />
    </section>
  );
}
