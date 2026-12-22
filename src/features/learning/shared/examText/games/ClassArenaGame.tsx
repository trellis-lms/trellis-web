"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { ARENA_PLAYERS } from "@/entities/learning/examText/examText.fixtures";
import { shuffled } from "@/entities/learning/examText/examText.flashcards";
import {
  ARENA,
  QUIZ_KINDS,
  TRUTH,
  arenaPoints,
  type QuizItem,
} from "@/entities/learning/examText/examText.games";
import { Check, CircleHelp, Crown, Play, Timer, Trophy, User, Users, Zap } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import {
  ARENA_JOIN_HOST,
  ARENA_PHASES as P,
  ARENA_PIN_DIGITS,
  type ArenaPhase,
} from "../examBuilder.constants";
import { GAME_HURRY_SECONDS, GAME_TICK_MS } from "@/features/learning/shared/games/games.constants";
import { DrainBar } from "./DrainBar";
import { BACKDROPS, GameBackdrop } from "@/features/learning/shared/games/GameBackdrop";
import { answerTile, GAME_TONES, TRUTH_LABEL } from "@/features/learning/shared/games/gameLook";

const MS = 1000;
const PODIUM_ORDER = [1, 0, 2] as const;
const PODIUM_HEIGHT = ["h-40", "h-28", "h-20"] as const;
const BOARD_SIZE = 5;
/** Message keys of the three join steps shown in the lobby. */
const LOBBY_STEPS = ["phone", "visit", "code"] as const;
/** A slight, alternating tilt makes the room code read like tiles on a game board. */
const DIGIT_TILT = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"] as const;
const SEAT_TONES = ["bg-tint-rose", "bg-tint-amber", "bg-tint-mint", "bg-info-subtle"] as const;

type BotAnswer = { name: string; optionId: string; atMs: number; isCorrect: boolean };

function randomPin() {
  return Array.from({ length: ARENA_PIN_DIGITS }, () => Math.floor(Math.random() * 10)).join("");
}

function botAnswers(item: QuizItem): BotAnswer[] {
  const right = item.options.find((option) => option.isCorrect);
  const wrong = item.options.filter((option) => !option.isCorrect);
  return ARENA_PLAYERS.map((player) => {
    const isCorrect = Math.random() < player.accuracy;
    const pick = isCorrect ? right : wrong[Math.floor(Math.random() * wrong.length)];
    // Players answer within the first three quarters of the time, the strong ones a little faster.
    const atMs = (0.15 + Math.random() * 0.6 * (1.2 - player.accuracy)) * ARENA.SECONDS_PER_QUESTION * MS;
    return { name: player.name, optionId: pick?.id ?? "", atMs, isCorrect: Boolean(pick?.isCorrect) };
  });
}

/** The teacher's screen of a live round: lobby, questions with a countdown, answers, standings. */
export function ClassArenaGame({ items, onFinish }: { items: QuizItem[]; onFinish: () => void }) {
  const t = useTranslations("examBuilder.games.arena");
  const tQuestion = useTranslations("examBuilder.question");
  const [phase, setPhase] = useState<ArenaPhase>(P.LOBBY);
  const [pin] = useState(randomPin);
  const [joined, setJoined] = useState(0);
  const [round, setRound] = useState<QuizItem[]>([]);
  const [index, setIndex] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [answers, setAnswers] = useState<BotAnswer[]>([]);
  const [scores, setScores] = useState<ReadonlyMap<string, number>>(new Map());
  const [gains, setGains] = useState<ReadonlyMap<string, number>>(new Map());
  const revealed = useRef(false);

  // Simulated learners join one by one, as they would from their phones.
  useEffect(() => {
    if (phase !== P.LOBBY || joined >= ARENA_PLAYERS.length) return;
    const timer = window.setTimeout(() => setJoined((value) => value + 1), ARENA.JOIN_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [phase, joined]);

  // The question clock: it ends the question when time is up or everyone has answered.
  useEffect(() => {
    if (phase !== P.QUESTION) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      const elapsed = current - startedAt;
      const allIn = answers.every((answer) => answer.atMs <= elapsed);
      if ((elapsed >= ARENA.SECONDS_PER_QUESTION * MS || allIn) && !revealed.current) {
        revealed.current = true;
        const gained = new Map(
          answers.map((answer) => [answer.name, arenaPoints(answer.isCorrect, answer.atMs)]),
        );
        setGains(gained);
        setScores((previous) => {
          const next = new Map(previous);
          for (const [name, points] of gained) next.set(name, (next.get(name) ?? 0) + points);
          return next;
        });
        setPhase(P.REVEAL);
      }
    }, GAME_TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, startedAt, answers]);

  const ask = (items_: QuizItem[], at: number) => {
    const item = items_[at];
    if (!item) return;
    const begin = Date.now();
    revealed.current = false;
    setIndex(at);
    setAnswers(botAnswers(item));
    setStartedAt(begin);
    setNow(begin);
    setPhase(P.QUESTION);
  };

  const start = () => {
    const picked = shuffled(items).slice(0, ARENA.ROUND_QUESTIONS);
    setRound(picked);
    setScores(new Map());
    ask(picked, 0);
  };

  const standings = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  const item = round[index];
  const elapsed = now - startedAt;
  const left = Math.max(0, Math.ceil(ARENA.SECONDS_PER_QUESTION - elapsed / MS));
  const answeredCount = answers.filter((answer) => answer.atMs <= elapsed).length;
  const optionLabel = (option: QuizItem["options"][number]) =>
    item?.kind === QUIZ_KINDS.TRUTH ? tQuestion(TRUTH_LABEL[option.id === TRUTH.TRUE ? 0 : 1]) : option.text;

  if (phase === P.LOBBY) {
    const canStart = joined >= 2 && items.length > 0;
    return (
      <div className="relative flex flex-1 flex-col gap-6 overflow-hidden rounded-card bg-brand px-5 py-6 text-on-brand md:px-8 lg:py-8">
        <GameBackdrop palette={BACKDROPS.ON_BRAND} />
        <div className="relative grid flex-1 gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-10">
          <div className="flex flex-col gap-5">
            <span className="flex flex-col gap-1">
              <span className="text-3xl font-semibold">{t("lobbyTitle")}</span>
              <span className="text-base">{t("lobbySubtitle")}</span>
            </span>
            <ol className="flex flex-col gap-2">
              {LOBBY_STEPS.map((step, at) => (
                <li key={step} className="flex items-center gap-3 rounded-control bg-brand-hover px-3 py-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-semibold text-fg-brand">
                    {at + 1}
                  </span>
                  <span className="text-sm font-medium">{t(`steps.${step}`, { host: ARENA_JOIN_HOST })}</span>
                </li>
              ))}
            </ol>
            <span className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("pin")}</span>
              <span className="flex gap-2">
                {pin.split("").map((digit, at) => (
                  <span
                    key={`${at}-${digit}`}
                    className={cn(
                      "flex h-20 flex-1 items-center justify-center rounded-control bg-surface font-mono text-5xl font-semibold text-fg tabular-nums",
                      DIGIT_TILT[at % DIGIT_TILT.length],
                    )}
                  >
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-3 rounded-card bg-surface p-4 text-fg md:p-5">
            <span className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-lg font-semibold">
                <Icon icon={Users} size="md" className="text-fg-brand" />
                {t("seats", { count: joined, total: ARENA_PLAYERS.length })}
              </span>
              <span className={cn("text-sm font-medium", canStart ? "text-success" : "text-fg-muted")}>
                {canStart ? t("ready") : t("waiting")}
              </span>
            </span>
            <ul className="grid flex-1 grid-cols-2 content-start gap-2 sm:grid-cols-4">
              {ARENA_PLAYERS.map((player, seat) =>
                seat < joined ? (
                  <li
                    key={player.name}
                    className={cn(
                      "flex animate-pop-in flex-col items-center gap-2 rounded-control px-2 py-4 text-center",
                      SEAT_TONES[seat % SEAT_TONES.length],
                    )}
                  >
                    <Avatar name={player.name} size="lg" />
                    <span className="text-sm font-semibold text-fg">{player.name}</span>
                  </li>
                ) : (
                  <li
                    key={player.name}
                    className="flex flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed border-border px-2 py-4 text-center text-fg-subtle"
                  >
                    <span className="flex size-12 items-center justify-center rounded-full bg-surface-sunken">
                      <Icon icon={User} size="md" />
                    </span>
                    <span className="text-xs font-medium">{t("emptySeat")}</span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="flex flex-wrap gap-2">
            {[
              {
                icon: CircleHelp,
                text: t("facts.questions", { count: Math.min(ARENA.ROUND_QUESTIONS, items.length) }),
              },
              { icon: Timer, text: t("facts.seconds", { seconds: ARENA.SECONDS_PER_QUESTION }) },
              { icon: Zap, text: t("facts.points", { points: ARENA.MAX_POINTS }) },
            ].map((fact) => (
              <span
                key={fact.text}
                className="flex items-center gap-1.5 rounded-control bg-brand-hover px-3 py-1.5 text-sm font-medium"
              >
                <Icon icon={fact.icon} size="sm" />
                {fact.text}
              </span>
            ))}
          </span>
          {/* The brand-coloured lobby would swallow a primary button, so it sits on a light base. */}
          <span className="rounded-control bg-surface">
            <Button
              variant="secondary"
              size="lg"
              label={t("start")}
              icon={<Icon icon={Play} size="sm" />}
              isDisabled={!canStart}
              onClick={start}
            />
          </span>
        </div>
      </div>
    );
  }

  if (phase === P.PODIUM)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-8 rounded-card bg-surface px-6 py-10">
        <span className="flex items-center gap-2 text-xl font-semibold text-fg">
          <Icon icon={Trophy} size="md" className="text-warning" />
          {t("podiumTitle")}
        </span>
        <div className="flex w-full max-w-2xl items-end justify-center gap-4">
          {PODIUM_ORDER.map((rank) => {
            const entry = standings[rank];
            if (!entry) return null;
            return (
              <div key={entry[0]} className="flex flex-1 flex-col items-center gap-2">
                {rank === 0 ? <Icon icon={Crown} size="lg" className="animate-rise text-warning" /> : null}
                <Avatar name={entry[0]} size={rank === 0 ? "lg" : "md"} />
                <span className="text-center text-sm font-semibold text-fg">{entry[0]}</span>
                <span className="text-xs text-fg-muted tabular-nums">
                  {t("points", { points: entry[1] })}
                </span>
                <span
                  className={cn(
                    "flex w-full items-start justify-center rounded-t-control pt-2 text-2xl font-semibold",
                    PODIUM_HEIGHT[rank],
                    rank === 0
                      ? "bg-warning text-on-brand"
                      : rank === 1
                        ? "bg-info-subtle text-info"
                        : "bg-tint-rose text-danger",
                  )}
                >
                  {rank + 1}
                </span>
              </div>
            );
          })}
        </div>
        <span className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" label={t("playAgain")} onClick={start} />
          <Button variant="secondary" label={t("close")} onClick={onFinish} />
        </span>
      </div>
    );

  if (!item) return null;
  const counts = new Map<string, number>();
  for (const answer of answers) counts.set(answer.optionId, (counts.get(answer.optionId) ?? 0) + 1);
  const isReveal = phase !== P.QUESTION;
  const isLast = index === round.length - 1;

  if (phase === P.BOARD)
    return (
      <div className="flex flex-1 flex-col gap-4 rounded-card bg-surface px-6 py-8 lg:px-10">
        <span className="text-lg font-semibold text-fg">
          {t("standings", { current: index + 1, total: round.length })}
        </span>
        <ol className="flex flex-col gap-2">
          {standings.slice(0, BOARD_SIZE).map(([name, points], rank) => (
            <li key={name} className="flex items-center gap-3 rounded-control bg-surface-sunken px-3 py-2">
              <span className="w-6 text-center text-sm font-semibold text-fg-muted tabular-nums">
                {rank + 1}
              </span>
              <Avatar name={name} size="sm" />
              <span className="min-w-0 flex-1 text-sm font-medium text-fg">{name}</span>
              {gains.get(name) ? (
                <span className="text-xs font-semibold text-success tabular-nums">
                  {t("gain", { points: gains.get(name) ?? 0 })}
                </span>
              ) : null}
              <span className="w-20 text-right text-sm font-semibold text-fg tabular-nums">{points}</span>
            </li>
          ))}
        </ol>
        <span className="flex justify-end">
          <Button
            variant="primary"
            label={isLast ? t("finish") : t("next")}
            onClick={() => (isLast ? setPhase(P.PODIUM) : ask(round, index + 1))}
          />
        </span>
      </div>
    );

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm font-semibold text-fg">
          {t("question", { current: index + 1, total: round.length })}
        </span>
        <span className="min-w-40 flex-1">
          <DrainBar
            label={t("timeLeft")}
            endAt={startedAt + ARENA.SECONDS_PER_QUESTION * MS}
            totalMs={ARENA.SECONDS_PER_QUESTION * MS}
            isRunning={!isReveal}
            tone={left <= GAME_HURRY_SECONDS / 2 ? GAME_TONES.BAR_HURRY : GAME_TONES.BAR_CALM}
          />
        </span>
        <span className="text-2xl font-semibold text-fg tabular-nums">{isReveal ? 0 : left}</span>
        <span className="flex items-center gap-1.5 text-sm text-fg-muted tabular-nums">
          <Icon icon={Users} size="sm" />
          {t("answered", { count: isReveal ? answers.length : answeredCount, total: answers.length })}
        </span>
      </div>

      <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3 rounded-card bg-surface px-6 py-8 text-center">
        <span className="max-w-4xl text-2xl leading-snug font-semibold break-words whitespace-pre-wrap text-fg lg:text-4xl">
          <MathText text={item.prompt} />
        </span>
        {item.statement ? <span className="text-lg text-fg">{item.statement}</span> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {item.options.map((option, slot) => {
          const tile = answerTile(slot);
          const count = counts.get(option.id) ?? 0;
          return (
            <div
              key={option.id}
              className={cn(
                "flex min-h-24 flex-col justify-center gap-2 rounded-card border-2 px-4 py-3 transition-opacity duration-normal",
                tile.idle,
                isReveal && !option.isCorrect && "opacity-40",
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-control",
                    tile.mark,
                  )}
                >
                  <Icon icon={tile.icon} size="md" />
                </span>
                <span className="min-w-0 flex-1 text-base font-semibold break-words text-fg">
                  {optionLabel(option)}
                </span>
                {isReveal && option.isCorrect ? (
                  <Icon icon={Check} size="md" className="shrink-0 text-success" />
                ) : null}
              </span>
              {isReveal ? (
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <ProgressBar
                      label={optionLabel(option)}
                      isLabelHidden
                      variant={option.isCorrect ? "success" : "neutral"}
                      value={count}
                      max={Math.max(1, answers.length)}
                    />
                  </span>
                  <span className="w-6 text-right text-sm font-semibold text-fg tabular-nums">{count}</span>
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      {isReveal ? (
        <span className="flex justify-end">
          <Button variant="primary" label={t("showStandings")} onClick={() => setPhase(P.BOARD)} />
        </span>
      ) : null}
    </div>
  );
}
