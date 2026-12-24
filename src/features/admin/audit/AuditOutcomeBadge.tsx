"use client";

import { Badge } from "@astryxdesign/core/Badge";
import { SECURITY_OUTCOMES } from "@/entities/audit/audit.constants";
import { parseSecurityOutcome } from "@/entities/audit/audit.utils";

export function AuditOutcomeBadge({ outcome, label }: { outcome: string; label: string }) {
  const known = parseSecurityOutcome(outcome);
  const variant =
    known === SECURITY_OUTCOMES.SUCCESS
      ? "success"
      : known === SECURITY_OUTCOMES.REJECTED
        ? "warning"
        : known === SECURITY_OUTCOMES.ERROR
          ? "error"
          : "neutral";
  return <Badge variant={variant} label={label} />;
}
