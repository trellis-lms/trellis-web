"use client";
import { useEffect, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import {
  REVIEW_GAMES,
  REVIEW_RESULTS,
  type ReviewGame,
} from "@/entities/learning/assessment/reviewGames.constants";
import type { ReviewSelection } from "@/entities/learning/assessment/reviewGames.types";
import {
  bestRaceScores,
  examReviewDecks,
  initialSelection,
  narrowDeck,
} from "@/entities/learning/assessment/reviewGames.selectors";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { Gamepad2, Layers, ListChecks, Maximize, Minimize, Timer, Trophy, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";

// The games and their motion library load when a student starts one, not with the review page.
const TimeAttackGame = dynamic(
  () => import("@/features/learning/shared/games/TimeAttackGame").then((mod) => mod.TimeAttackGame),
  { ssr: false },
);
// The picker brings form controls the deck list does not need, so it loads on first open too.
const ReviewPicker = dynamic(() => import("./ReviewPicker").then((mod) => mod.ReviewPicker), { ssr: false });
const ExamCardPractice = dynamic(() => import("./ExamCardPractice").then((mod) => mod.ExamCardPractice), {
  ssr: false,
});

/** Each game keeps the colour it has in the exam builder, so a teacher and a student see the same game. */
const GAME_LOOK = {
  [REVIEW_GAMES.RACE]: { icon: Timer, tile: "bg-tint-amber", ink: "text-warning" },
  [REVIEW_GAMES.CARDS]: { icon: Layers, tile: "bg-tint-mint", ink: "text-success" },
} as const;

type Panel = { roundId: string; game: ReviewGame | null; keys: string[] };

/**
 * Released papers replayed as games: a 60-second race over the questions with a short key, and the
 * whole paper as flip cards. Only questions whose keys the release rules show ever reach a deck.
 */
export function ExamGames() {
  const t = useTranslations("learnerReview.games"),
    runtime = useOptionalAssessmentRuntime(),
    preview = useOptionalInstructorPreview(),
    instance = useId(),
    serial = useRef(0),
    section = useRef<HTMLElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  // Kept per paper while the student stays on the page, so "play again" and coming back reuse it.
  const [selections, setSelections] = useState<ReadonlyMap<string, ReviewSelection>>(new Map());
  const [error, setError] = useState<InstructorError | null>(null);
  const [isFull, setIsFull] = useState(false);
  // Esc leaves the browser's full screen; the panel follows it back to its place on the page.
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setIsFull(false);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  if (!runtime || !preview) return null;
  const decks = examReviewDecks(runtime.deliveries);
  const best = bestRaceScores(preview.model.reviewGameRuns, learnerMemberId(preview.learnerIdentity.id));
  const deck = panel ? decks.find((item) => item.roundId === panel.roundId) : undefined;

  /**
   * The whole page goes full screen and the panel covers it, rather than the panel alone: confetti
   * draws on the page, and a full-screen element would hide it.
   */
  function toggleFull() {
    if (isFull) {
      setIsFull(false);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    setIsFull(true);
    // Embedded frames may refuse full screen; the panel still covers the page then.
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  function show(next: Panel | null) {
    if (!next) {
      setIsFull(false);
      if (document.fullscreenElement) void document.exitFullscreen();
    }
    setPanel(next);
    setError(null);
    // The panel replaces the deck list in place; bring its top into view on a long review page.
    if (next) requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
  }

  async function record(roundId: string, score: number) {
    if (!preview) return;
    serial.current += 1;
    const command = { clientRunId: `${instance}:${roundId}:${serial.current}`, roundId, score };
    await new Promise((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.recordReviewGame(command);
    setError(result.ok ? null : result.error);
  }

  const playing = panel?.game && deck ? { game: panel.game, deck: narrowDeck(deck, panel.keys) } : null;
  const look = playing ? GAME_LOOK[playing.game] : null;

  return (
    <section ref={section} className="min-w-0 scroll-mt-4 space-y-3">
      <div>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("note")}</p>
      </div>

      {panel && deck ? (
        <div
          className={cn(
            "relative isolate min-w-0 bg-canvas",
            isFull
              ? "fixed inset-0 z-dialog overflow-y-auto"
              : "overflow-hidden rounded-card border border-border",
          )}
        >
          <ColorBlocks />
          <div
            className={cn(
              "relative flex min-w-0 flex-col gap-4 p-4 lg:p-6",
              // Enlarged, the board sits in a readable column in the middle of the screen.
              isFull && "mx-auto min-h-full w-full max-w-5xl justify-center py-10",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-control",
                    look ? look.tile : "bg-surface",
                  )}
                >
                  <Icon
                    icon={look ? look.icon : ListChecks}
                    size="md"
                    className={look ? look.ink : "text-fg-muted"}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold break-words">
                    {playing ? t(`${playing.game}.name`) : t("picker.title")}
                  </span>
                  <span className="block text-xs break-words text-fg-muted">
                    {playing ? t("playingCount", { name: deck.name, count: panel.keys.length }) : deck.name}
                  </span>
                </span>
              </span>
              <span className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  label={isFull ? t("shrink") : t("enlarge")}
                  icon={<Icon icon={isFull ? Minimize : Maximize} size="sm" />}
                  onClick={toggleFull}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  label={playing ? t("leave") : t("picker.close")}
                  icon={<Icon icon={X} size="sm" />}
                  onClick={() => show(playing ? { ...panel, game: null } : null)}
                />
              </span>
            </div>
            {error ? (
              <p className="text-sm text-danger">
                {t(error === INSTRUCTOR_ERRORS.NOT_FOUND ? "errors.notFound" : "errors.failure")}
              </p>
            ) : null}
            {playing ? (
              playing.game === REVIEW_GAMES.RACE ? (
                <TimeAttackGame
                  key={panel.keys.join()}
                  items={playing.deck.items}
                  best={best.get(deck.roundId) ?? 0}
                  onFinish={(score) => {
                    void record(deck.roundId, score);
                  }}
                />
              ) : (
                <ExamCardPractice key={panel.keys.join()} cards={playing.deck.cards} />
              )
            ) : (
              <ReviewPicker
                deck={deck}
                selection={selections.get(deck.roundId) ?? initialSelection(deck)}
                onChange={(selection) => setSelections(new Map(selections).set(deck.roundId, selection))}
                onPlay={(game, keys) => show({ roundId: deck.roundId, game, keys })}
              />
            )}
          </div>
        </div>
      ) : decks.length ? (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {decks.map((item) => {
            const top = best.get(item.roundId);
            const missed = item.questions.filter(
              (question) => question.result === REVIEW_RESULTS.WRONG,
            ).length;
            return (
              <li
                key={item.roundId}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
              >
                <div className="min-w-0">
                  <p className="font-semibold break-words">{item.name}</p>
                  {item.className ? <p className="text-xs text-fg-muted">{item.className}</p> : null}
                </div>
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="text-xs text-fg-muted">{t("questions")}</dt>
                    <dd className="font-semibold">{item.questions.length}</dd>
                  </div>
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="text-xs text-fg-muted">{t("missed")}</dt>
                    <dd className={cn("font-semibold", missed > 0 && "text-danger")}>{missed}</dd>
                  </div>
                  <div className="rounded-control bg-canvas px-3 py-2">
                    <dt className="flex items-center gap-1 text-xs text-fg-muted">
                      <Icon icon={Trophy} size="sm" className="text-warning" />
                      {t("best")}
                    </dt>
                    <dd className="font-semibold">{top === undefined ? t("noBest") : top}</dd>
                  </div>
                </dl>
                <div className="mt-auto">
                  <Button
                    size="sm"
                    variant="primary"
                    label={t("picker.open")}
                    icon={<Icon icon={ListChecks} size="sm" />}
                    onClick={() => show({ roundId: item.roundId, game: null, keys: [] })}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-canvas">
            <Icon icon={Gamepad2} size="md" color="secondary" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-fg-muted">{t("emptyNote")}</p>
          </div>
        </div>
      )}
    </section>
  );
}
