"use client";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Check } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

export type StartStep = {
  key: string;
  icon: LucideIcon;
  title: string;
  description: string;
  action: string;
  href: string;
  done: boolean;
};

type StartGuideProps = {
  title: string;
  description: string;
  progressLabel: string;
  doneLabel: string;
  hideLabel: string;
  steps: readonly StartStep[];
  onHide: () => void;
  /** Opens the guided tour of the same chain. */
  tourLink?: ReactNode;
};

/**
 * A new person's first screen is empty, so the home leads with the few things that fill it, in order.
 * Each step ticks itself off from the store; the next one to do carries the main button.
 */
export function StartGuide({
  title,
  description,
  progressLabel,
  doneLabel,
  hideLabel,
  steps,
  onHide,
  tourLink,
}: StartGuideProps) {
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done)?.key;
  return (
    <section aria-label={title} className="space-y-4 rounded-card border border-border bg-surface p-5">
      <span className="flex flex-wrap items-start justify-between gap-3">
        <span className="max-w-2xl min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          <span className="mt-1 block text-sm text-fg-muted">{description}</span>
        </span>
        <span className="flex flex-wrap items-center gap-3">
          {tourLink}
          <span className="w-32 space-y-1">
            <span className="block text-right text-xs text-fg-muted">{progressLabel}</span>
            <ProgressBar
              label={progressLabel}
              isLabelHidden
              value={done}
              max={steps.length}
              variant="accent"
            />
          </span>
          <Button size="sm" variant="ghost" label={hideLabel} onClick={onHide} />
        </span>
      </span>
      <ol className="divide-y divide-border overflow-hidden rounded-card border border-border">
        {steps.map((step, index) => (
          <li
            key={step.key}
            className={cn(
              "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]",
              step.key === next ? "bg-surface" : "bg-surface-sunken",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                step.done ? "bg-success-subtle text-success" : "bg-surface-raised text-fg-muted",
              )}
            >
              {step.done ? <Icon icon={Check} size="sm" /> : index + 1}
            </span>
            <span className="min-w-0 space-y-0.5">
              <span className="flex items-center gap-2">
                <Icon icon={step.icon} size="sm" />
                <span className={cn("font-semibold", step.done && "text-fg-muted line-through")}>
                  {step.title}
                </span>
              </span>
              <span className="block text-sm text-fg-muted">{step.description}</span>
            </span>
            <span className="col-start-2 sm:col-start-auto">
              {step.done ? (
                <span className="text-sm font-medium text-success">{doneLabel}</span>
              ) : (
                <Button
                  size="sm"
                  variant={step.key === next ? "primary" : "secondary"}
                  label={step.action}
                  href={step.href}
                />
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
