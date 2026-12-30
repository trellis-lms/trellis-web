"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Takes the place of the link form while something happens to the request, and takes the focus with
 * it: the button that was pressed is gone, and this is where to look.
 */
export function CaptionRequestState({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="rounded-dialog focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </div>
  );
}
