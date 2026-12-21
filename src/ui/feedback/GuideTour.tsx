"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@astryxdesign/core/Button";
import { cn } from "../lib/cn";

export type GuideStep = {
  id: string;
  /** The `id` of the element the callout points at; without one the callout sits in the middle. */
  targetId?: string;
  title: string;
  body: string;
};

export type GuideLabels = {
  next: string;
  back: string;
  skip: string;
  done: string;
};

type Props = {
  steps: readonly GuideStep[];
  /** Index of the step on show. */
  step: number;
  onStepChange: (step: number) => void;
  /** Called by "Skip", by Esc and by the last step's button: the tour is over. */
  onClose: () => void;
  /** Accessible name of the whole tour. */
  label: string;
  /** Already translated, e.g. "2 / 4". */
  stepCountLabel: string;
  labels: GuideLabels;
};

type Box = { top: number; left: number; width: number; height: number; radius: number };

/** Air around a target that draws no edge of its own, such as a group of buttons, and the corner it gets. */
const TARGET_PADDING = 6;
const PADDED_RADIUS = 14;
/** Wide enough to darken the whole page from any target. */
const SCRIM_SPREAD = "0 0 0 200vmax var(--overlay)";
const REMEASURE_MS = 400;
const CALLOUT_WIDTH = 352;
const CALLOUT_WIDTH_CSS = `min(${CALLOUT_WIDTH}px, calc(100vw - 2rem))`;
const VIEWPORT_MARGIN = 16;
const CALLOUT_GAP = 12;
/** Below this share of the viewport height the callout opens under the target, above it otherwise. */
const BELOW_LIMIT = 0.55;

/** The target's box in viewport coordinates, kept in step with scrolling and resizing. */
function useTargetBox(targetId: string | undefined): Box | null {
  const [box, setBox] = useState<Box | null>(null);

  // Measures the page, an external system; every setState happens in a frame or event callback.
  useEffect(() => {
    let isScrolled = false;
    const measure = () => {
      const element = targetId ? document.getElementById(targetId) : null;
      if (!element) {
        setBox(null);
        return;
      }
      if (!isScrolled) {
        isScrolled = true;
        element.scrollIntoView({ block: "center" });
      }
      const rect = element.getBoundingClientRect();
      // A card is hugged along its own corners: a ring set apart from its border reads as a gap.
      const ownRadius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const padding = ownRadius > 0 ? 0 : TARGET_PADDING;
      const next = {
        top: rect.top - padding,
        left: rect.left - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
        radius: ownRadius || PADDED_RADIUS,
      };
      // The same box again is not a change: the retry timer would otherwise re-render the tour forever.
      setBox((previous) =>
        previous &&
        previous.top === next.top &&
        previous.left === next.left &&
        previous.width === next.width &&
        previous.height === next.height &&
        previous.radius === next.radius
          ? previous
          : next,
      );
    };
    const frame = requestAnimationFrame(measure);
    // The target may be a lazy block that mounts after the tour opens, so look again until it is there.
    const retry = window.setInterval(measure, REMEASURE_MS);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(retry);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [targetId]);

  return box;
}

/**
 * A guided tour over the real page: a scrim with a hole around the target, a callout beside it, and
 * "Next" / "Skip". It is a modal `<dialog>`, so focus stays inside and the page behind is inert; Esc
 * ends it. The caller owns the step and the text, so the same component serves any screen.
 */
export function GuideTour({ steps, step, onStepChange, onClose, label, stepCountLabel, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = steps[step];
  const box = useTargetBox(current?.targetId);
  const isLast = step >= steps.length - 1;

  // The native modal gives the focus trap and the inert page; it is opened and closed with the component.
  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open) return undefined;
    element.showModal();
    return () => element.close();
  }, []);

  // Each step puts the focus back on "Next", so Enter walks the tour from the keyboard.
  useEffect(() => {
    dialog.current?.querySelector<HTMLButtonElement>("[data-guide-next] button")?.focus();
  }, [step]);

  if (!current) return null;

  // Without a measured target (or before the first measure) the callout is centred by CSS alone, so a
  // server render and the first client render agree; the window is only read once a box exists.
  const placement: CSSProperties = { width: CALLOUT_WIDTH_CSS };
  if (box) {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(CALLOUT_WIDTH, viewportWidth - VIEWPORT_MARGIN * 2);
    placement.width = width;
    placement.left = Math.min(Math.max(box.left, VIEWPORT_MARGIN), viewportWidth - width - VIEWPORT_MARGIN);
    if (box.top + box.height < viewportHeight * BELOW_LIMIT)
      placement.top = box.top + box.height + CALLOUT_GAP;
    else placement.bottom = viewportHeight - box.top + CALLOUT_GAP;
  } else {
    placement.top = "50%";
    placement.left = "50%";
    placement.transform = "translate(-50%, -50%)";
  }

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-0 backdrop:bg-transparent"
    >
      {box ? (
        // One element draws the ring and the scrim around it, so the hole has the ring's rounded corners.
        <div
          aria-hidden
          className="pointer-events-none fixed border-2 border-brand"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
            borderRadius: box.radius,
            boxShadow: SCRIM_SPREAD,
          }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-overlay" />
      )}
      <div
        role="group"
        aria-label={current.title}
        className={cn(
          "fixed flex flex-col gap-3 rounded-card border border-border bg-surface p-4",
          "text-fg motion-safe:animate-fade-in",
        )}
        style={placement}
      >
        <p className="text-xs font-medium text-fg-muted">{stepCountLabel}</p>
        <h2 className="text-base font-semibold">{current.title}</h2>
        <p className="text-sm text-fg-muted">{current.body}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {isLast ? <span /> : <Button size="sm" variant="ghost" label={labels.skip} onClick={onClose} />}
          <span className="flex items-center gap-2">
            {step > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                label={labels.back}
                onClick={() => onStepChange(step - 1)}
              />
            ) : null}
            <span data-guide-next>
              <Button
                size="sm"
                variant="primary"
                label={isLast ? labels.done : labels.next}
                onClick={() => (isLast ? onClose() : onStepChange(step + 1))}
              />
            </span>
          </span>
        </div>
      </div>
    </dialog>
  );
}
