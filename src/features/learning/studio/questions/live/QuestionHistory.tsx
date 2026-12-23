"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuestionRevisions } from "@/entities/questionBank/questionBank.queries";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";

/** The saved versions of a question, newest first; an exam keeps the one it was saved with. */
export function QuestionHistory({ questionId }: { questionId: string }) {
  const t = useTranslations("instructor.live");
  const locale = useLocale() as Locale;
  const revisions = useQuestionRevisions(questionId);
  if (!revisions.data?.length) return null;
  return (
    <section className="min-w-0 rounded-card border border-border bg-surface p-4">
      <h2 className="font-semibold">{t("history")}</h2>
      <ol className="mt-2 divide-y divide-border">
        {revisions.data.map((item) => (
          <li key={item.revisionId} className="min-w-0 py-3">
            <p className="text-xs text-fg-muted">
              {t("revision", { number: item.revision ?? 1 })} · {formatDateTime(item.savedAt, locale)}
            </p>
            <p className="mt-1 text-sm break-words">
              <MathText text={item.prompt} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
