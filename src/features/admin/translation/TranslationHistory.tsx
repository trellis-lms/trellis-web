"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TRANSLATION_PROVIDER_NAMES } from "@/entities/adminTranslation/translationProviders.constants";
import { useTranslationHistory } from "@/entities/adminTranslation/translationProviders.queries";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { formatDateTime } from "@/shared/lib/format";
import { CursorPager } from "@/shared/pagination/CursorPager";

export function TranslationHistory() {
  const t = useTranslations("adminTranslation.history");
  const locale = useLocale();
  const history = useTranslationHistory();
  const pager = useCursorPages({
    data: history.data && { pages: history.data.pages.map((page) => ({ items: page.entries })) },
    hasNextPage: history.hasNextPage,
    isFetchingNextPage: history.isFetchingNextPage,
    fetchNextPage: history.fetchNextPage,
  });
  const entries = pager.items ?? [];
  return (
    <section aria-labelledby="translation-history" className="min-w-0">
      <h2 id="translation-history" className="text-lg font-semibold">
        {t("title")}
      </h2>
      {history.isPending ? <Skeleton className="mt-3 h-24 w-full rounded-card" /> : null}
      {history.isSuccess && !entries.length ? (
        <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
      ) : null}
      <ol className="mt-3 divide-y divide-border">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="grid min-w-0 gap-1 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
          >
            <ul className="min-w-0">
              {entry.changes.map((change) => {
                const name = change.provider ? TRANSLATION_PROVIDER_NAMES[change.provider] : "";
                return <li key={`${change.kind}-${name}`}>{t(`changes.${change.kind}`, { name })}</li>;
              })}
            </ul>
            <p className="text-fg-muted">
              {t("meta", {
                author: entry.author ?? t("unknownAuthor"),
                time: formatDateTime(entry.at, locale),
              })}
            </p>
          </li>
        ))}
      </ol>
      {history.isError ? (
        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-3">
          <p className="text-sm text-danger">{t("error")}</p>
          <Button
            size="sm"
            variant="secondary"
            label={t("retry")}
            onClick={() => void (history.isFetchNextPageError ? history.fetchNextPage() : history.refetch())}
          />
        </div>
      ) : null}
      <CursorPager pager={pager} />
    </section>
  );
}
