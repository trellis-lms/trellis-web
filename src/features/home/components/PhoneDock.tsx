"use client";

import { useEffect, useState, type RefObject } from "react";
import { Button } from "@astryxdesign/core/Button";
import { cn } from "@/ui/lib/cn";

type PhoneDockProps = {
  /** The field the bar leads back to; the bar shows once it has been scrolled past. */
  target: RefObject<HTMLFormElement | null>;
  label: string;
};

/** The bar at the bottom of the phone page: the same way in, one tap from anywhere below the field. */
export function PhoneDock({ target, label }: PhoneDockProps) {
  const [isPast, setIsPast] = useState(false);

  useEffect(() => {
    const node = target.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setIsPast(Boolean(entry) && !entry?.isIntersecting && (entry?.boundingClientRect.top ?? 0) < 0),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [target]);

  const backToField = () => {
    target.current?.scrollIntoView({ block: "center" });
    target.current?.querySelector("input")?.focus({ preventScroll: true });
  };

  return (
    <div
      inert={!isPast}
      className={cn(
        "fixed inset-x-0 bottom-0 z-sticky border-t border-border bg-surface px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-[translate,visibility] duration-normal ease-standard motion-reduce:transition-none md:hidden [&_button]:min-h-12 [&_button]:w-full",
        isPast ? "visible translate-y-0" : "invisible translate-y-full",
      )}
    >
      <Button variant="primary" size="lg" label={label} onClick={backToField} />
    </div>
  );
}
