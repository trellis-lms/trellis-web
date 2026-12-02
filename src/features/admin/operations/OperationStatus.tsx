"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { CircleCheck, CircleAlert, Clock3, CircleX } from "@/ui/icons/lucide";
import type { EventState, HealthState, JobState } from "@/entities/adminOperations/adminOperations.types";
import {
  EVENT_STATES,
  HEALTH_STATES,
  JOB_STATES,
} from "@/entities/adminOperations/adminOperations.constants";
import { cn } from "@/ui/lib/cn";

export function OperationStatus({ state }: { state: EventState | HealthState | JobState }) {
  const t = useTranslations("adminAccess.operations");
  const success =
    state === EVENT_STATES.DELIVERED || state === JOB_STATES.SUCCEEDED || state === HEALTH_STATES.HEALTHY;
  const danger =
    state === EVENT_STATES.DEAD || state === JOB_STATES.FAILED || state === HEALTH_STATES.UNAVAILABLE;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm",
        success ? "text-success" : danger ? "text-danger" : "text-fg-muted",
      )}
    >
      <Icon
        icon={
          success ? CircleCheck : danger ? CircleX : state === HEALTH_STATES.DEGRADED ? CircleAlert : Clock3
        }
        size="sm"
      />
      {t(`states.${state}`)}
    </span>
  );
}
