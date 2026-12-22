"use client";

import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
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
  /** The current step names a target that never appeared on the page. */
  onTargetMissing?: () => void;
  /** Accessible name of the whole tour. */
  label: string;
  /** Already translated, e.g. "2 / 4". */
  stepCountLabel: string;
  labels: GuideLabels;
};

type Box = {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: number;
  calloutHeight: number;
};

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
/** How long a lazy page gets to mount the target before it counts as missing. */
const TARGET_TIMEOUT_MS = 6000;
/** The least of an oversized target worth lighting beside a callout docked on an edge. */
const MIN_VISIBLE_TARGET = 48;
const SCROLL_BLOCKS = { CENTER: "center", START: "start" } as const;

const roomBeside = (height: number) => height + CALLOUT_GAP + VIEWPORT_MARGIN;

/** The target's box in viewport coordinates, kept in step with scrolling and resizing. */
function useTargetBox(
  targetId: string | undefined,
  callout: RefObject<HTMLDivElement | null>,
  onMissing: (() => void) | undefined,
): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  const missing = useRef(onMissing);

  useEffect(() => {
    missing.current = onMissing;
  });

  // Measures the page, an external system; every setState happens in a frame or event callback.
  useEffect(() => {
    let isScrolled = false;
    let isMoved = false;
    const since = Date.now();
    const measure = () => {
      const element = targetId ? document.getElementById(targetId) : null;
      if (!element) {
        setBox(null);
        if (targetId && Date.now() - since > TARGET_TIMEOUT_MS) missing.current?.();
        return;
      }
      if (!isScrolled) {
        isScrolled = true;
        element.scrollIntoView({ block: SCROLL_BLOCKS.CENTER });
      }
      let rect = element.getBoundingClientRect();
      const calloutHeight = callout.current?.offsetHeight ?? 0;
      const room = roomBeside(calloutHeight);
      // Centred, a tall target can leave no room on either side; at the top it leaves the most below.
      if (!isMoved && rect.top < room && window.innerHeight - rect.bottom < room) {
        isMoved = true;
        const margin = element.style.scrollMarginTop;
        element.style.scrollMarginTop = `${VIEWPORT_MARGIN}px`;
        element.scrollIntoView({ block: SCROLL_BLOCKS.START });
        element.style.scrollMarginTop = margin;
        rect = element.getBoundingClientRect();
      }
      // A card is hugged along its own corners: a ring set apart from its border reads as a gap.
      const ownRadius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const padding = ownRadius > 0 ? 0 : TARGET_PADDING;
      const next = {
        top: rect.top - padding,
        left: rect.left - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
        radius: ownRadius || PADDED_RADIUS,
        calloutHeight,
      };
      // The same box again is not a change: the retry timer would otherwise re-render the tour forever.
      setBox((previous) =>
        previous &&
        previous.top === next.top &&
        previous.left === next.left &&
        previous.width === next.width &&
        previous.height === next.height &&
        previous.radius === next.radius &&
        previous.calloutHeight === next.calloutHeight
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
  }, [targetId, callout]);

  return box;
}

type Placement = {
  callout: CSSProperties;
  /** The lit part of the target: all of it unless the screen cannot hold it beside the callout. */
  hole: { top: number; height: number };
};

/**
 * Where the callout goes so that it does not cover the target: under it, over it, or at one side.
 * A target too large for that keeps only the part the callout, docked on an edge, leaves free.
 */
function placeBeside(box: Box): Placement {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(CALLOUT_WIDTH, viewportWidth - VIEWPORT_MARGIN * 2);
  const left = Math.min(Math.max(box.left, VIEWPORT_MARGIN), viewportWidth - width - VIEWPORT_MARGIN);
  const room = roomBeside(box.calloutHeight);
  const bottomEdge = box.top + box.height;
  const hole = { top: box.top, height: box.height };
  if (viewportHeight - bottomEdge >= room)
    return { hole, callout: { width, left, top: bottomEdge + CALLOUT_GAP } };
  if (box.top >= room)
    return { hole, callout: { width, left, bottom: viewportHeight - box.top + CALLOUT_GAP } };
  const top = Math.max(
    VIEWPORT_MARGIN,
    Math.min(box.top, viewportHeight - box.calloutHeight - VIEWPORT_MARGIN),
  );
  const rightEdge = box.left + box.width;
  if (viewportWidth - rightEdge >= roomBeside(width))
    return { hole, callout: { width, top, left: rightEdge + CALLOUT_GAP } };
  if (box.left >= roomBeside(width))
    return { hole, callout: { width, top, left: box.left - width - CALLOUT_GAP } };

  const litEnd = Math.min(bottomEdge, viewportHeight - room);
  if (litEnd - Math.max(box.top, 0) >= MIN_VISIBLE_TARGET)
    return {
      hole: { top: box.top, height: litEnd - box.top },
      callout: { width, left, bottom: VIEWPORT_MARGIN },
    };
  // The page could not scroll the target up far enough: the callout takes the top instead.
  const litStart = Math.max(box.top, room);
  return {
    hole: { top: litStart, height: Math.max(0, bottomEdge - litStart) },
    callout: { width, left, top: VIEWPORT_MARGIN },
  };
}

/**
 * A guided tour over the real page: a scrim with a hole around the target, a callout beside it, and
 * "Next" / "Skip". It is a modal `<dialog>`, so focus stays inside and the page behind is inert; Esc
 * ends it. The caller owns the step and the text, so the same component serves any screen.
 */
export function GuideTour({
  steps,
  step,
  onStepChange,
  onClose,
  onTargetMissing,
  label,
  stepCountLabel,
  labels,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const current = steps[step];
  const box = useTargetBox(current?.targetId, callout, onTargetMissing);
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
  const placed = box ? placeBeside(box) : null;
  if (placed) Object.assign(placement, placed.callout);
  else {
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
      {box && placed ? (
        // One element draws the ring and the scrim around it, so the hole has the ring's rounded corners.
        <div
          aria-hidden
          className="pointer-events-none fixed border-2 border-brand"
          style={{
            top: placed.hole.top,
            left: box.left,
            width: box.width,
            height: placed.hole.height,
            borderRadius: box.radius,
            boxShadow: SCRIM_SPREAD,
          }}
        />
      ) : (
        <div aria-hidden className="fixed inset-0 bg-overlay" />
      )}
      <div
        ref={callout}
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
