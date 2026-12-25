"use client";
import type { LucideIcon } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";

/** The whole screen says one thing: the room is gone, full, or closed to this person. */
export function LiveNotice({
  icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action: { label: string } & ({ href: string } | { onClick: () => void });
}) {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-canvas p-4">
      <ColorBlocks />
      <div className="relative flex w-full max-w-sm flex-col items-center gap-4 rounded-card border border-border bg-surface px-6 py-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-card bg-surface-sunken text-fg-muted">
          <Icon icon={icon} size="lg" />
        </span>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-fg-muted">{body}</p>
        <Button variant="primary" {...action} />
      </div>
    </main>
  );
}
