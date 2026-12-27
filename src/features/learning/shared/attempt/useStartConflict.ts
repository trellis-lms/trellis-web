"use client";
import { useEffect, useRef, useState } from "react";
import { deviceConflictOf } from "@/entities/examAttempts/examAttempts.conflict";

/**
 * The device conflict a start was refused for. While the conflict is on screen its notice holds the
 * only way to try again: the page takes its own start button away and gives `startRef` and
 * `retryRef` to the two buttons, so keyboard focus moves to the one that is left.
 */
export function useStartConflict(error: unknown, isStarting: boolean) {
  const refused = deviceConflictOf(error);
  const [held, setHeld] = useState(refused);
  // A retry clears the request's error while it runs; the notice stays until the answer is back.
  if (!isStarting && held !== refused) setHeld(refused);
  const conflict = isStarting ? held : refused;
  const hasConflict = Boolean(conflict);

  const startRef = useRef<HTMLButtonElement>(null),
    retryRef = useRef<HTMLButtonElement>(null),
    hadConflict = useRef(hasConflict);
  useEffect(() => {
    if (hadConflict.current === hasConflict) return;
    hadConflict.current = hasConflict;
    // Only focus that went with the removed button is brought back, never taken from elsewhere.
    if (document.activeElement !== document.body) return;
    (hasConflict ? retryRef : startRef).current?.focus();
  }, [hasConflict]);

  return { conflict, startRef, retryRef };
}
