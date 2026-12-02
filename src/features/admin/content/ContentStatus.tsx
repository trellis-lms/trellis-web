"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { CircleAlert, CircleCheck, Clock3 } from "@/ui/icons/lucide";
import { QUESTION_STATES, RIGHTS_STATES } from "@/entities/adminContent/adminContent.constants";
import type { ContentQuestion, Dataset } from "@/entities/adminContent/adminContent.types";
import { cn } from "@/ui/lib/cn";
export function ContentStatus({ state }: { state: ContentQuestion["state"] | Dataset["rights"] }) {
  const t = useTranslations("adminContent");
  const approved = state === QUESTION_STATES.APPROVED;
  const denied = state === RIGHTS_STATES.REVOKED || state === QUESTION_STATES.REJECTED;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs font-medium",
        approved ? "text-success" : denied ? "text-danger" : "text-fg-muted",
      )}
    >
      <Icon icon={approved ? CircleCheck : denied ? CircleAlert : Clock3} size="xsm" />
      {t(`states.${state}`)}
    </span>
  );
}
