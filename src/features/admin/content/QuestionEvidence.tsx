"use client";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { questionQualityFlags } from "@/entities/adminContent/adminContent.preview";
import { QUESTION_STATES } from "@/entities/adminContent/adminContent.constants";
import type { ContentQuestion } from "@/entities/adminContent/adminContent.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatNumber } from "@/shared/lib/format";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { ContentStatus } from "./ContentStatus";

export function QuestionEvidence({ question }: { question: ContentQuestion }) {
  const t = useTranslations("adminContent");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const content = useAdminContent();
  const { can } = useAdminPreview();

  const source = content.model.datasets.find(
    (item) => item.id === question.datasetId && item.scope === question.scope,
  );

  const allowed = content.canUseSource(question.datasetId, question.datasetVersion, question.scope);
  const flags = questionQualityFlags(content.model, question);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ContentStatus state={question.state} />
        <p className="text-xs text-fg-muted">
          {t("questionRevision", { version: formatNumber(question.revision, locale) })}
        </p>
      </div>
      {question.usageReferences.length ? (
        <p className="rounded-control bg-info-subtle p-3 text-sm text-fg-brand">{t("pinnedNote")}</p>
      ) : null}
      {!allowed ? (
        <p className="rounded-control bg-warning-subtle p-3 text-sm">{t("sourceBlocked")}</p>
      ) : (
        <>
          <p className="text-base leading-relaxed font-medium">{question.stem}</p>
          <ol className="flex flex-col gap-2">
            {question.options.map((option) => (
              <li
                key={option.id}
                className="rounded-control border border-border bg-surface-sunken px-3 py-2 text-sm"
              >
                {option.text}
              </li>
            ))}
          </ol>
          {can(CAPABILITIES.QUESTION_ANSWERS) ? (
            <details className="rounded-control border border-border p-4">
              <summary className="cursor-pointer text-sm font-medium">{t("reviewAnswer")}</summary>
              <p className="mt-3 text-sm">
                {t("answerLabel")}:{" "}
                {question.options.find((item) => item.id === question.answerId)?.text ?? t("missingAnswer")}
              </p>
              <p className="mt-2 text-sm text-fg-muted">{question.rationale}</p>
            </details>
          ) : (
            <p className="text-xs text-fg-muted">{t("answersRestricted")}</p>
          )}
        </>
      )}
      <div>
        <h3 className="text-sm font-medium">{t("checks")}</h3>
        {flags.length ? (
          <ul className="mt-2 flex flex-col gap-1 text-sm text-danger">
            {flags.map((flag) => (
              <li key={flag}>{t(`flags.${flag}`)}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-fg-muted">
            {t(
              !allowed
                ? "sourceNextStep"
                : question.state === QUESTION_STATES.APPROVED
                  ? "approvedNote"
                  : question.state === QUESTION_STATES.REJECTED
                    ? "rejectedNote"
                    : "checksPassed",
            )}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3 text-sm font-medium text-fg-brand">
        {source && can(CAPABILITIES.DATASETS_READ) ? (
          <Link href={ADMIN_PREVIEW_ROUTES.dataset(source.id)}>{source.title}</Link>
        ) : (
          <span className="text-fg-muted">{tCommon("workspace.restricted")}</span>
        )}
        {question.generationRunId && can(CAPABILITIES.AI_READ) ? (
          <Link href={ADMIN_PREVIEW_ROUTES.aiRun(question.generationRunId)}>{t("generationHistory")}</Link>
        ) : null}
      </div>
      {question.usageReferences.length ? (
        <div>
          <h3 className="text-sm font-medium">{t("usageReferences")}</h3>
          <ul className="mt-2 text-xs text-fg-muted">
            {question.usageReferences.map((reference) => (
              <li key={reference}>{reference}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <details className="rounded-control border border-border p-4">
        <summary className="cursor-pointer text-sm font-medium">{t("reviewContext")}</summary>
        <div className="mt-4 flex flex-col gap-3">
          {" "}
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-fg-muted">{t("objective")}</dt>
              <dd className="mt-1">{question.objective}</dd>
            </div>
            <div>
              <dt className="text-xs text-fg-muted">{t("difficultyEstimate")}</dt>
              <dd className="mt-1">
                {t("estimateScore", { score: formatNumber(question.estimatedDifficulty, locale) })}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fg-muted">{t("qualityEstimate")}</dt>
              <dd className="mt-1">
                {t("estimateScore", { score: formatNumber(question.qualityEstimate, locale) })}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-fg-muted">{t("sourceVersion")}</dt>
              <dd className="mt-1">{formatNumber(question.datasetVersion, locale)}</dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-fg-muted">{t("estimatesNote")}</p>
        </div>
      </details>
      <AdminTechnicalDetails>
        <p>
          {question.id} · {question.chunkId}
        </p>
        <p>{t("originalVersionPreserved")}</p>
      </AdminTechnicalDetails>
    </div>
  );
}
