"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { CircleAlert, CircleCheck, Info, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

export const TOAST_TONES = { SUCCESS: "success", INFO: "info", ERROR: "error" } as const;
export type ToastTone = (typeof TOAST_TONES)[keyof typeof TOAST_TONES];

const LOOK: Record<ToastTone, { icon: typeof Info; badge: string; bar: string }> = {
  [TOAST_TONES.SUCCESS]: { icon: CircleCheck, badge: "bg-tint-mint text-success", bar: "bg-success" },
  [TOAST_TONES.INFO]: { icon: Info, badge: "bg-info-subtle text-info", bar: "bg-info" },
  [TOAST_TONES.ERROR]: { icon: CircleAlert, badge: "bg-tint-rose text-danger", bar: "bg-danger" },
};

/**
 * The content of every app toast: a tone icon, the message, a close button and, from `sm` up, a bar
 * that runs out with the auto-hide timer; on a phone the card stays as low as it can. The card
 * around it (surface, border, stacking, the timer itself) belongs to the Astryx viewport; this only
 * lays out what is inside.
 */
export function ToastCard({
  body,
  tone,
  dismissLabel,
  onDismiss,
  durationMs,
}: {
  body: ReactNode;
  tone: ToastTone;
  dismissLabel: string;
  onDismiss: () => void;
  /** The auto-hide time, so the bar empties exactly when the toast leaves; null when it stays. */
  durationMs: number | null;
}) {
  const look = LOOK[tone];
  const bar = useRef<HTMLSpanElement>(null);

  // The bar is a browser animation, so it runs every frame without re-rendering the toast.
  useEffect(() => {
    const element = bar.current;
    if (!element || durationMs === null) return;
    const animation = element.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
      duration: durationMs,
      easing: "linear",
      fill: "forwards",
    });
    // Astryx holds the timer while the pointer rests on the card or the window is in the
    // background; the bar holds with it, so it always shows the time really left.
    const card = element.closest(".astryx-toast");
    let isHovered = false;
    let isWindowHeld = !document.hasFocus();
    const sync = () => (isHovered || isWindowHeld ? animation.pause() : animation.play());
    const blur = () => {
      isWindowHeld = true;
      sync();
    };
    const focus = () => {
      isWindowHeld = false;
      sync();
    };
    const enter = () => {
      isHovered = true;
      sync();
    };
    const leave = () => {
      isHovered = false;
      sync();
    };
    sync();
    card?.addEventListener("pointerenter", enter);
    card?.addEventListener("pointerleave", leave);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    return () => {
      card?.removeEventListener("pointerenter", enter);
      card?.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      animation.cancel();
    };
  }, [durationMs]);

  return (
    <span className="flex w-full min-w-64 flex-col gap-3">
      <span className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-7 shrink-0 animate-scale-in items-center justify-center rounded-full sm:size-9",
            look.badge,
          )}
        >
          <Icon icon={look.icon} size="md" />
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium text-fg">{body}</span>
        <IconButton
          label={dismissLabel}
          variant="ghost"
          size="sm"
          icon={<Icon icon={X} />}
          onClick={onDismiss}
        />
      </span>
      {durationMs === null ? null : (
        <span className="hidden h-1 overflow-hidden rounded-control bg-surface-sunken sm:block">
          <span ref={bar} className={cn("block h-full w-full origin-left", look.bar)} />
        </span>
      )}
    </span>
  );
}
