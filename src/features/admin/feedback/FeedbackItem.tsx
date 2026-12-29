"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Selector } from "@astryxdesign/core/Selector";
import { FEEDBACK_STATES } from "@/entities/feedback/feedback.constants";
import type { AdminFeedback, FeedbackState } from "@/entities/feedback/feedback.types";
import { usePageName } from "@/features/feedback/shared/usePageName";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { maskedPagePath } from "@/shared/navigation/pagePath";

const STATE_TONES = {
  [FEEDBACK_STATES.NEW]: "info",
  [FEEDBACK_STATES.SEEN]: "neutral",
  [FEEDBACK_STATES.DONE]: "success",
} as const;

export function FeedbackItem({
  item,
  isSaving,
  onStateChange,
}: {
  item: AdminFeedback;
  isSaving: boolean;
  onStateChange: (state: FeedbackState) => void;
}) {
  const t = useTranslations("feedback");
  const locale = useLocale() as Locale;
  const pageName = usePageName();
  const sender = item.sender.displayName ?? t("admin.unknownSender");
  const page = item.pagePath
    ? [pageName(item.pagePath), maskedPagePath(item.pagePath)].filter(Boolean).join(" · ")
    : t("admin.noPage");

  return (
    <article className="flex min-w-0 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge label={t(`kinds.${item.kind}`)} />
        <Badge variant={STATE_TONES[item.state]} label={t(`states.${item.state}`)} />
        <span className="text-xs text-fg-subtle">{formatDateTime(item.createdAt, locale)}</span>
      </div>
      <p className="text-sm break-words whitespace-pre-wrap">{item.message}</p>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <dl className="min-w-0 text-xs text-fg-muted">
          <div className="break-words">
            <dt className="sr-only">{t("admin.sender")}</dt>
            <dd>{item.sender.email ? `${sender} · ${item.sender.email}` : sender}</dd>
          </div>
          <div className="break-all">
            <dt className="inline">{t("admin.page")} </dt>
            <dd className="inline">{page}</dd>
          </div>
        </dl>
        <div className="w-full shrink-0 sm:w-40">
          <Selector
            label={t("admin.changeState", { name: sender })}
            isLabelHidden
            size="sm"
            value={item.state}
            isDisabled={isSaving}
            options={Object.values(FEEDBACK_STATES).map((value) => ({ value, label: t(`states.${value}`) }))}
            onChange={(value) => {
              if (value !== item.state) onStateChange(value as FeedbackState);
            }}
          />
        </div>
      </div>
    </article>
  );
}
