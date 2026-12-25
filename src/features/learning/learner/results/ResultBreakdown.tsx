"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { MathText } from "@/features/learning/shared/math/MathText";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { ResultChoices } from "@/features/learning/shared/attempt/ResultChoices";

const CHOICE_KINDS: readonly string[] = [QUESTION_KINDS.SINGLE_CHOICE, QUESTION_KINDS.MULTI_CHOICE];

/** A released paper question by question, as far as the round's release rules publish it. */
export function ResultBreakdown({ attempt }: { attempt: LearnerDelivery["history"][number] }) {
  const t = useTranslations("learnerRounds.result"),
    tResults = useTranslations("learnerRounds.results");
  const outcomes = attempt.outcomes ?? [];
  // Choices come with the "responses" channel, the key with the "answers" channel: each is absent when
  // the round's release rules withhold it, and the page then shows only what it was given.
  const responses = new Map((attempt.releasedResponses ?? []).map((item) => [item.revisionId, item]));
  const keys = new Map((attempt.answers ?? []).map((item) => [item.revisionId, item.options]));
  const showsPoints = outcomes.some((item) => item.points !== undefined);
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-lg font-semibold">{t("byQuestion")}</h2>
      {outcomes.length ? (
        <ol className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {outcomes.map((item, index) => {
            const response = responses.get(item.revisionId);
            return (
              <li key={item.revisionId} className="min-w-0 space-y-2 px-4 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 font-medium break-words whitespace-pre-wrap">
                    {t("question", { number: index + 1 })} · <MathText text={item.prompt} />
                  </p>
                  {item.points !== undefined ? (
                    <span className={`text-sm font-semibold ${scoreTone(item.points, item.maximum)}`}>
                      {tResults("score", { score: item.points, maximum: item.maximum })}
                    </span>
                  ) : (
                    <span className="text-xs text-fg-muted">{t("outOf", { maximum: item.maximum })}</span>
                  )}
                </div>
                {response?.kind && CHOICE_KINDS.includes(response.kind) && response.choices.length ? (
                  <ResultChoices
                    choices={response.choices}
                    chosenIds={response.options}
                    keyIds={keys.get(item.revisionId)}
                  />
                ) : null}
                {item.feedback ? (
                  <div className="rounded-control bg-canvas p-3">
                    <Badge variant="info" label={t("feedback")} />
                    <p className="mt-2 text-sm whitespace-pre-wrap">{item.feedback}</p>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      ) : null}
      {!showsPoints ? <p className="text-xs text-fg-muted">{t("answersWithheld")}</p> : null}
    </section>
  );
}
