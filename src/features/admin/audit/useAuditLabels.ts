"use client";

import { useTranslations } from "next-intl";
import { AUDIT_ACTOR_TYPES, AUDIT_AGGREGATE_USER, AUDIT_TABS } from "@/entities/audit/audit.constants";
import type { ResolvedName } from "@/entities/audit/audit.queries";
import type { AuditTab } from "@/entities/audit/audit.types";
import {
  auditActionKey,
  auditAggregateKey,
  parseSecurityAction,
  parseSecurityOutcome,
} from "@/entities/audit/audit.utils";
import type { AuditRow } from "./auditRows";

/** Plain-language text for what the log stores as codes and ids; neither ever reaches the list. */
export function useAuditLabels(names: ReadonlyMap<string, ResolvedName> = new Map()) {
  const t = useTranslations("adminAccess.auditLog");

  const actionLabel = (action: string, tab: AuditTab) => {
    if (tab === AUDIT_TABS.SECURITY) {
      const known = parseSecurityAction(action);
      return known ? t(`securityActions.${known}`) : t("unknownAction");
    }
    const key = auditActionKey(action);
    return key ? t(`actions.${key}`) : t("unknownAction");
  };

  const typeLabel = (type: string) => {
    const key = auditAggregateKey(type);
    return key ? t(`types.${key}`) : t("unknownType");
  };

  const accountName = (id: string, fallback: string) => {
    const resolved = names.get(id);
    if (resolved?.name) return resolved.name;
    return resolved?.isPending ? t("loadingName") : fallback;
  };

  const actorLabel = (row: Pick<AuditRow, "actorType" | "actorId">) => {
    if (row.actorType === AUDIT_ACTOR_TYPES.SYSTEM) return t("actors.system");
    if (row.actorType === AUDIT_ACTOR_TYPES.ANONYMOUS) return t("actors.anonymous");
    const fallback =
      row.actorType === AUDIT_ACTOR_TYPES.SERVICE ? t("actors.service") : t("actors.otherAccount");
    return accountName(row.actorId, fallback);
  };

  const targetLabel = (row: AuditRow) => {
    if (!row.targetType) return t("noTarget");
    const type = typeLabel(row.targetType);
    const name =
      row.targetType === AUDIT_AGGREGATE_USER && row.targetId ? names.get(row.targetId)?.name : undefined;
    return name ? t("namedTarget", { type, name }) : type;
  };

  const outcomeLabel = (outcome: string) => {
    const known = parseSecurityOutcome(outcome);
    return known ? t(`outcomes.${known}`) : t("unknownOutcome");
  };

  return { actionLabel, typeLabel, actorLabel, targetLabel, outcomeLabel, accountName };
}
