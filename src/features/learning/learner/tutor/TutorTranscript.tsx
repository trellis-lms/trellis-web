"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { TutorExchange } from "@/entities/learning/tutor/tutor.types";
import {
  TUTOR_ACTIONS as A,
  TUTOR_STATES as S,
  TUTOR_FEEDBACK as F,
  TUTOR_PROMPTS as P,
} from "@/entities/learning/tutor/tutor.constants";
import { tutorExchangeReadable } from "@/entities/learning/tutor/tutor.preview";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
import { TutorCitationDialog } from "./TutorCitationDialog";
import { TutorReportDialog } from "./TutorReportDialog";
export function TutorTranscript({ exchanges }: { exchanges: TutorExchange[] }) {
  const t = useTranslations("learnerTutor"),
    locale = useLocale(),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const [sourceId, setSourceId] = useState<string | null>(null),
    [reportId, setReportId] = useState<string | null>(null);
  const report = exchanges.find((item) => item.id === reportId);
  return (
    <section className="min-w-0 space-y-4" aria-label={t("conversation")}>
      {!exchanges.length ? (
        <p className="rounded-control bg-info-subtle p-4 text-sm leading-relaxed">{t("start")}</p>
      ) : (
        <ol className="divide-y divide-border">
          {exchanges.map((exchange) => {
            const readable = tutorExchangeReadable(preview.model, preview, exchange);
            return (
              <li key={exchange.id} className="space-y-3 py-5">
                <p className="text-xs text-fg-muted">{formatDateTime(exchange.at, locale)}</p>
                <h3 className="text-sm font-semibold break-words">
                  {readable
                    ? exchange.prompt === P.CUSTOM
                      ? exchange.question
                      : t(`prompts.${exchange.prompt}`)
                    : t("sourceUnavailable")}
                </h3>
                {readable ? (
                  <>
                    <p className="text-xs font-medium text-fg-brand">{t("sampleAnswer")}</p>
                    <p className="text-sm leading-relaxed whitespace-pre-line">
                      {exchange.state === S.ANSWER ? exchange.answer : t(`states.${exchange.state}`)}
                    </p>
                    {exchange.state === S.ANSWER ? (
                      <>
                        <ul className="flex flex-wrap gap-2">
                          {exchange.sourceIds.map((id) => {
                            const source = preview.model.sources.find((item) => item.id === id);
                            return (
                              <li key={id}>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  label={source?.title ?? t("sourceUnavailable")}
                                  onClick={() => setSourceId(id)}
                                />
                              </li>
                            );
                          })}
                        </ul>
                        <section className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={exchange.feedback === F.HELPFUL ? "secondary" : "ghost"}
                            label={t("helpful")}
                            isDisabled={action.pending}
                            onClick={() => {
                              void action.run({
                                kind: A.FEEDBACK,
                                exchangeId: exchange.id,
                                value: F.HELPFUL,
                              });
                            }}
                          />
                          <Button
                            size="sm"
                            variant={exchange.feedback === F.UNHELPFUL ? "secondary" : "ghost"}
                            label={t("unhelpful")}
                            isDisabled={action.pending}
                            onClick={() => {
                              void action.run({
                                kind: A.FEEDBACK,
                                exchangeId: exchange.id,
                                value: F.UNHELPFUL,
                              });
                            }}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            label={t("report.title")}
                            onClick={() => setReportId(exchange.id)}
                          />
                        </section>
                        {exchange.feedback ? (
                          <p className="text-xs text-fg-muted">{t("feedbackSaved")}</p>
                        ) : null}
                      </>
                    ) : (
                      <p className="text-xs text-fg-muted">{t("fallback")}</p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-fg-muted">{t("redacted")}</p>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <LearnerActionNotice error={action.error} />
      <TutorCitationDialog sourceId={sourceId} onClose={() => setSourceId(null)} />
      {report ? (
        <TutorReportDialog key={report.id} exchange={report} onClose={() => setReportId(null)} />
      ) : null}
    </section>
  );
}
