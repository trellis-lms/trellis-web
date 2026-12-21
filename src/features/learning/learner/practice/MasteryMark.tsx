"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { MASTERY } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { Mastery } from "@/entities/learning/videoPractice/videoPractice.types";
import { Circle, CircleCheck, CircleDot } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** Each level has its own shape as well as its own colour, so it reads without telling colours apart. */
const MASTERY_MARKS = {
  [MASTERY.KNOWN]: { icon: CircleCheck, className: "text-success" },
  [MASTERY.LEARNING]: { icon: CircleDot, className: "text-warning" },
  [MASTERY.NEW]: { icon: Circle, className: "text-fg-subtle" },
} as const;

/** How well a sentence is known, small enough to sit in a list of sentences. */
export function MasteryMark({ mastery }: { mastery: Mastery }) {
  const t = useTranslations("videoPractice.mastery");
  const mark = MASTERY_MARKS[mastery];
  return (
    <span role="img" aria-label={t(mastery)} title={t(mastery)} className={cn("grid", mark.className)}>
      <Icon icon={mark.icon} size="sm" />
    </span>
  );
}
