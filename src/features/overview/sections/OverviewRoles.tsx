"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@/i18n/navigation";
import { OVERVIEW_RELATIONSHIPS, OVERVIEW_STATES } from "@/entities/overview/overview.constants";
import type { OverviewState, RelationshipFilter } from "@/entities/overview/overview.types";
import { useOverviewRelationships } from "@/entities/overview/overview.queries";
import { screenStateOf } from "@/shared/lib/screenState";
import { formatDate } from "@/shared/lib/format";
import { OverviewSection } from "./OverviewSection";
export function OverviewRoles({
  userId,
  state,
  enabled,
}: {
  userId: string;
  state: OverviewState;
  enabled: boolean;
}) {
  const t = useTranslations("overview");
  const locale = useLocale();
  const [relationship, setRelationship] = useState<RelationshipFilter>(OVERVIEW_RELATIONSHIPS.ALL);
  const query = useOverviewRelationships(
    userId,
    relationship,
    state,
    enabled && state !== OVERVIEW_STATES.LOADING,
  );
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" aria-label={t("filterRoles")}>
        {Object.values(OVERVIEW_RELATIONSHIPS).map((value) => (
          <Button
            key={value}
            size="sm"
            label={t(`relationships.${value}`)}
            variant={relationship === value ? "primary" : "secondary"}
            aria-pressed={relationship === value}
            onClick={() => setRelationship(value)}
          />
        ))}
      </div>
      <OverviewSection
        title={t("roles")}
        state={screenStateOf(query, { isEmpty: rows.length === 0 })}
        onRetry={() => void query.refetch()}
        empty={<p className="text-sm text-fg-muted">{t("emptyRoles")}</p>}
      >
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={row.href}
                className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-fg-brand"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{row.title}</p>
                  <p className="mt-1 text-sm text-fg-muted">
                    {t(`relationships.${row.relationship}`)} · {t(`status.${row.status}`)}
                  </p>
                </div>
                <p className="text-xs text-fg-subtle">
                  {t("lastActivity", { date: formatDate(row.lastActivity, locale) })}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </OverviewSection>
      {query.hasNextPage ? (
        <Button
          label={t("loadMore")}
          isLoading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        />
      ) : null}
    </div>
  );
}
