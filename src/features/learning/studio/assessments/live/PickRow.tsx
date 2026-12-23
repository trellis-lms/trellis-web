"use client";

import type { ReactNode } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { MathText } from "@/features/learning/shared/math/MathText";
import { Check } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** One question of a list to pick from, with its formulas rendered. */
export function PickRow({
  text,
  meta,
  isPicked,
  isUsed = false,
  onToggle,
}: {
  text: string;
  meta?: ReactNode;
  isPicked: boolean;
  /** Already in the exam: shown ticked and cannot be picked again. */
  isUsed?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isPicked || isUsed}
      disabled={isUsed}
      onClick={onToggle}
      className={cn(
        "flex w-full items-start gap-3 rounded-control border px-3 py-3 text-left transition-colors duration-fast",
        isPicked ? "border-brand bg-surface-hover" : "border-border hover:bg-surface-hover",
        isUsed && "cursor-not-allowed opacity-60",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-control border",
          isPicked || isUsed ? "border-brand bg-brand text-on-brand" : "border-border-strong",
        )}
      >
        {isPicked || isUsed ? <Icon icon={Check} size="sm" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm break-words text-fg">
          <MathText text={text} />
        </span>
        {meta ? <span className="text-xs text-fg-muted">{meta}</span> : null}
      </span>
    </button>
  );
}
