import { GUIDE_STATES, type GuideState } from "@/entities/guides/guides.constants";

/** What a home draws where its getting-started card goes: the card, the way back to it, or nothing. */
export type StartGuideView<Step> =
  { kind: "card"; steps: Step[]; onHide: () => void } | { kind: "hidden"; onShow: () => void } | null;

type Guide = { isReady: boolean; state: GuideState; setEnabled: (enabled: boolean) => void };

/** A finished card goes by itself, unless the person switched it back on. */
export function startGuideView<Step extends { done: boolean }>(
  guide: Guide,
  steps: Step[] | undefined,
): StartGuideView<Step> {
  if (!guide.isReady) return null;
  if (guide.state === GUIDE_STATES.OFF) return { kind: "hidden", onShow: () => guide.setEnabled(true) };
  if (!steps || (guide.state === GUIDE_STATES.DEFAULT && steps.every((step) => step.done))) return null;
  return { kind: "card", steps, onHide: () => guide.setEnabled(false) };
}
