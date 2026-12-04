"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { CircleCheck, CircleAlert, Clock3 } from "@/ui/icons/lucide";
import { AI_LEDGER_STATES, AI_PROVIDER_STATES, AI_RUN_STATES } from "@/entities/adminAi/adminAi.constants";
import type { AiProviderState, AiRunState } from "@/entities/adminAi/adminAi.types";
import { cn } from "@/ui/lib/cn";
export function AiStatus({
  state,
}: {
  state: AiProviderState | AiRunState | (typeof AI_LEDGER_STATES)[keyof typeof AI_LEDGER_STATES];
}) {
  const t = useTranslations("adminAi");
  const good =
    state === AI_PROVIDER_STATES.READY ||
    state === AI_RUN_STATES.COMPLETED ||
    state === AI_LEDGER_STATES.RECONCILED;
  const bad = state === AI_PROVIDER_STATES.UNAVAILABLE || state === AI_RUN_STATES.FAILED;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm",
        good ? "text-success" : bad ? "text-danger" : "text-fg-muted",
      )}
    >
      <Icon icon={good ? CircleCheck : bad ? CircleAlert : Clock3} size="sm" />
      {t(`states.${state}`)}
    </span>
  );
}
