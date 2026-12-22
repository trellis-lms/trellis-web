import type { ReactNode } from "react";
import { EmptyState } from "@astryxdesign/core/EmptyState";

export type FirstUseStep = { key: string; title: string; note: string };

type FirstUseProps = {
  title: string;
  description: string;
  action?: ReactNode;
  steps: readonly FirstUseStep[];
};

/**
 * A list page someone opens before they have anything in it: no zero counters, filters or tabs,
 * only what the page is for, the button that fills it and the few steps that follow.
 */
export function FirstUse({ title, description, action, steps }: FirstUseProps) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EmptyState title={title} description={description} actions={action} />
      <ol className="grid gap-3 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.key} className="flex gap-3 rounded-card border border-border bg-surface p-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-info-subtle text-sm font-semibold">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{step.title}</span>
              <span className="mt-1 block text-sm text-fg-muted">{step.note}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
