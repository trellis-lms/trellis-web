"use client";
import type { ReactNode } from "react";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { AreaSwitchGate } from "@/features/shell/AreaSwitchGate";
import { useToastPosition } from "@/shared/hooks/useToastPosition";

/** The paper's header stays on screen, so a toast always starts below it: it holds the timer and hand-in. */

/**
 * What the exam page needs in place of the app shell: the toast
 * viewport (the leave warning is a toast). No sidebar, top bar, header or footer: a taker has no
 * way out of the paper except the page itself.
 */
export function ExamFrame({ children }: { children: ReactNode }) {
  const toastPosition = useToastPosition();
  return (
    <ToastViewport position={toastPosition}>
      <AreaSwitchGate>{children}</AreaSwitchGate>
    </ToastViewport>
  );
}
