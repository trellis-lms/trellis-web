"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import type { ReadExam } from "@/entities/questionSetSharing/questionSetSharing.api";
import { useReadExam } from "@/entities/questionSetSharing/questionSetSharing.queries";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ArrowLeft, Copy } from "@/ui/icons/lucide";
import { AccessPathBadges } from "./AccessPathBadges";
import { SharedExamQuestion } from "./SharedExamQuestion";

const LiveCopyDialog = dynamic(() =>
  import("../live/LiveCopyDialog").then((module) => module.LiveCopyDialog),
);

/** An exam someone else owns: what it asks and why the reader can see it, with nothing to change in it. */
export function SharedExamPage({ examId }: { examId: string }) {
  const t = useTranslations("examSharing.view"),
    tRoot = useTranslations();
  const exam = useReadExam(examId);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("back")}
        href={STUDIO_ROUTES.studioSharedExams}
      />
    </span>
  );

  let body;
  if (exam.error instanceof ApiError && exam.error.status === HTTP_STATUS.NOT_FOUND)
    body = <EmptyState title={t("goneTitle")} description={t("goneNote")} />;
  else if (exam.isError)
    body = (
      <ErrorState
        title={t("loadFailed")}
        description={getApiErrorMessage(exam.error, tRoot)}
        retryLabel={t("retry")}
        onRetry={() => void exam.refetch()}
      />
    );
  else if (!exam.data)
    body = (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
        <Skeleton height={96} />
        <Skeleton height={240} />
      </div>
    );
  else body = <Paper examId={examId} exam={exam.data} />;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      {body}
    </div>
  );
}

function Paper({ examId, exam }: { examId: string; exam: ReadExam }) {
  const t = useTranslations("examSharing.view"),
    locale = useLocale() as Locale;
  const [isCopying, setCopying] = useState(false);
  const sections = exam.sections;
  return (
    <>
      <header className="flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-5">
        <TrailName name={exam.title} />
        <h1 className="text-2xl font-semibold break-words">{exam.title}</h1>
        <p className="text-sm text-fg-muted">
          {[
            exam.subject,
            t("meta", { questions: exam.questionCount ?? 0, points: exam.totalPoints }),
            exam.ownerName ? t("ownedBy", { name: exam.ownerName }) : null,
            t("updated", { date: formatDateTime(exam.savedAt, locale) }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {exam.description ? <p className="text-sm break-words">{exam.description}</p> : null}
      </header>

      <section className="min-w-0 space-y-3 rounded-card border border-border bg-surface p-5">
        <h2 className="text-lg font-semibold">{t("accessTitle")}</h2>
        <AccessPathBadges paths={exam.accessPaths} />
        <ul className="space-y-1 text-sm">
          {exam.accessPaths.map((path) => (
            <li key={path}>{t(`access.${path}`)}</li>
          ))}
        </ul>
      </section>

      <section className="min-w-0 space-y-3">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-fg-muted">{t("readOnly")}</p>
          <span className="shrink-0">
            <Button
              variant="primary"
              icon={<Icon icon={Copy} size="sm" />}
              label={t("copy")}
              aria-haspopup="dialog"
              onClick={() => setCopying(true)}
            />
          </span>
        </div>
        {sections.map((section, index) => (
          <div key={index} className="space-y-2">
            {section.title ? <h3 className="font-semibold break-words">{section.title}</h3> : null}
            <ol className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface px-5 sm:px-6">
              {section.questions.map((question, position) => (
                <SharedExamQuestion
                  key={question.questionRevisionId}
                  question={question}
                  number={
                    sections.slice(0, index).reduce((sum, before) => sum + before.questions.length, 0) +
                    position +
                    1
                  }
                />
              ))}
            </ol>
          </div>
        ))}
      </section>
      {isCopying ? (
        <LiveCopyDialog
          source={{
            id: examId,
            title: exam.title,
            isShared: true,
            items: sections
              .flatMap((section) => section.questions)
              .map((question) => ({
                revisionId: question.questionRevisionId,
                prompt: question.prompt,
                points: question.points,
              })),
          }}
          onClose={() => setCopying(false)}
        />
      ) : null}
    </>
  );
}
