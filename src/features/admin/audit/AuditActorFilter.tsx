"use client";

import { Token } from "@astryxdesign/core/Token";
import { Typeahead, type SearchableItem } from "@astryxdesign/core/Typeahead";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useAccountNames, useSearchPeople } from "@/entities/audit/audit.queries";
import { useAuditLabels } from "./useAuditLabels";

/**
 * "Who did it" is chosen by name, never typed as an id. Without `user:read` there is no directory to
 * search, so a filter set from a detail dialog is only shown, and can be removed.
 */
export function AuditActorFilter({
  actor,
  onChange,
}: {
  actor: string | undefined;
  onChange: (actor: string | undefined) => void;
}) {
  const t = useTranslations("adminAccess.auditLog");
  const { can } = useCan();
  const searchPeople = useSearchPeople();
  const { names } = useAccountNames(actor ? [actor] : []);
  const { accountName } = useAuditLabels(names);
  const source = useMemo(
    () => ({
      search: async (query: string): Promise<SearchableItem<string | undefined>[]> =>
        (await searchPeople(query)).map((person) => ({
          id: person.id,
          label: person.label,
          auxiliaryData: person.email,
        })),
      bootstrap: (): SearchableItem<string | undefined>[] => [],
    }),
    [searchPeople],
  );
  const label = actor ? accountName(actor, t("actors.otherAccount")) : "";

  if (!can(PERMISSIONS.USER_READ)) {
    return actor ? (
      <Token label={t("filters.actorIs", { name: label })} onRemove={() => onChange(undefined)} />
    ) : null;
  }
  return (
    <div className="w-full min-w-0 sm:w-60">
      <Typeahead
        label={t("filters.actor")}
        isLabelHidden
        size="sm"
        placeholder={t("filters.actorHint")}
        emptySearchText={t("filters.actorEmpty")}
        searchSource={source}
        value={actor ? { id: actor, label } : null}
        onChange={(item) => onChange(item?.id)}
        renderItem={(item) => (
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{item.label}</span>
            {item.auxiliaryData ? (
              <span className="truncate text-xs text-fg-muted">{item.auxiliaryData}</span>
            ) : null}
          </span>
        )}
      />
    </div>
  );
}
