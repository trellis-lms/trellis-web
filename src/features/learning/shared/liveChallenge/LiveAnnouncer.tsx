"use client";
import { useTranslations } from "next-intl";
import { LIVE_PHASES as P, type LivePhase } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveQuestion } from "@/entities/liveChallenge/liveChallenge.types";
import { LIVE_HURRY_SECONDS, secondsLeft } from "./liveLook";

/** Tells a screen reader that a question opened and that time is short: twice a question, not every second. */
export function LiveAnnouncer({
  phase,
  position,
  question,
  now,
}: {
  phase: LivePhase;
  position: number;
  question: LiveQuestion | null;
  now: number;
}) {
  const t = useTranslations("liveChallenge.question");
  const isOpen = phase === P.OPEN && question !== null;
  const isHurry = isOpen && secondsLeft(question.closesAt, now) <= LIVE_HURRY_SECONDS;
  return (
    <p role="status" className="sr-only">
      {!isOpen
        ? ""
        : isHurry
          ? t("announceHurry", { seconds: LIVE_HURRY_SECONDS })
          : t("announceOpen", {
              number: position + 1,
              seconds: secondsLeft(question.closesAt, question.opensAt),
            })}
    </p>
  );
}
