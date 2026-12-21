"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { isPartOfSpeech } from "@/entities/learning/review/review.constants";
import { examTermsFor } from "@/entities/learning/review/review.examTerms";
import { cardInDeck, learnerCards } from "@/entities/learning/review/review.selectors";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useSessionLink } from "../review/shared/useSessionLink";

/**
 * The words the teacher marked as key terms of this exam, on the result page of a round whose
 * results are published (the caller checks that). Adding them to the review is the student's choice;
 * terms the teacher adds later offer the button again for just the new ones.
 */
export function ExamKeyTermsBlock({ assessmentId }: { assessmentId: string }) {
  const sessionLink = useSessionLink();
  const t = useTranslations("learnerRounds.result.keyTerms"),
    tPos = useTranslations("learnerReview.session.pos"),
    preview = useOptionalInstructorPreview();
  const [failed, setFailed] = useState(false);
  const learnerId = preview?.learnerIdentity.id ?? "";
  const view = preview ? examTermsFor(preview.model, learnerId, assessmentId) : null;
  if (!preview || !view) return null;

  const pending = new Set(view.pending.map((term) => term.id));
  const addedCount = view.terms.length - view.pending.length;
  const hasDeck = learnerCards(preview.model, learnerId).some((card) => cardInDeck(card, assessmentId));

  return (
    <section
      aria-label={t("title")}
      className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
    >
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>
      <ul className="divide-y divide-border">
        {view.terms.map((term) => (
          <li key={term.id} className="flex min-w-0 flex-col gap-1 py-3 first:pt-0 last:pb-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-semibold break-words">{term.word}</span>
              {term.partOfSpeech && isPartOfSpeech(term.partOfSpeech) ? (
                <Badge variant="neutral" label={tPos(term.partOfSpeech)} />
              ) : null}
              {addedCount > 0 && view.pending.length > 0 && !pending.has(term.id) ? (
                <Badge variant="success" label={t("addedBadge")} />
              ) : null}
            </p>
            <p className="text-sm break-words">{term.meaning}</p>
            {term.example ? <p className="text-sm break-words text-fg-muted">{term.example}</p> : null}
          </li>
        ))}
      </ul>
      {view.pending.length ? (
        <div className="flex min-w-0 flex-col gap-2">
          {addedCount > 0 ? <p className="text-sm text-fg-muted">{t("newTerms")}</p> : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              label={t("addAll", { count: view.pending.length })}
              onClick={() => setFailed(!preview.addExamTerms(assessmentId).ok)}
            />
            {hasDeck ? (
              <Button
                variant="secondary"
                label={t("review")}
                {...sessionLink(LEARNING_ROUTES.reviewSession(assessmentId))}
              />
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="success" label={t("added")} />
          {hasDeck ? (
            <Button
              variant="secondary"
              label={t("review")}
              {...sessionLink(LEARNING_ROUTES.reviewSession(assessmentId))}
            />
          ) : null}
        </div>
      )}
      {failed ? (
        <p role="alert" className="text-sm text-fg-muted">
          {t("failed")}
        </p>
      ) : null}
    </section>
  );
}
