"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { shuffled } from "@/entities/learning/examText/examText.flashcards";
import {
  GAME_XP,
  QUIZ_KINDS,
  TIME_ATTACK,
  TRUTH,
  comboMultiplier,
  isTextCorrect,
  type QuizItem,
} from "@/entities/learning/examText/examText.games";
import { Check, Flame, CircleMinus, Timer, Trophy, X, Zap } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { GAME_HURRY_SECONDS, GAME_PHASES, GAME_TICK_MS, type GamePhase } from "../examBuilder.constants";
import { answerTile, GAME_TONES, TRUTH_LABEL } from "./gameLook";
import { TimerRing } from "./TimerRing";

type Feedback = { isCorrect: boolean; chosen: string | null; gained: number };
const MS = 1000;
const TRUTH_TILES = [
  { id: TRUTH.TRUE, icon: Check, idle: "border-success bg-tint-mint", mark: "bg-success text-on-brand" },
  { id: TRUTH.FALSE, icon: X, idle: "border-danger bg-tint-rose", mark: "bg-danger text-on-danger" },
] as const;

export function TimeAttackGame({
  items,
  best,
  onFinish,
}: {
  items: QuizItem[];
  best: number;
  onFinish: (score: number) => void;
}) {
  const t = useTranslations("examBuilder.games.timeAttack");
  const tQuestion = useTranslations("examBuilder.question");
  const [phase, setPhase] = useState<GamePhase>(GAME_PHASES.READY);
  const [queue, setQueue] = useState<QuizItem[]>([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [typed, setTyped] = useState("");
  const finished = useRef(false);
  const scoreRef = useRef(0);

  // The countdown is a clock outside React: it ticks while a round runs and ends the round.
  useEffect(() => {
    if (phase !== GAME_PHASES.PLAYING) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endAt && !finished.current) {
        finished.current = true;
        setPhase(GAME_PHASES.DONE);
        onFinish(scoreRef.current);
      }
    }, GAME_TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, endAt, onFinish]);

  const start = () => {
    const begin = Date.now();
    finished.current = false;
    scoreRef.current = 0;
    setQueue(shuffled(items));
    setIndex(0);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setCorrect(0);
    setAnswered(0);
    setFeedback(null);
    setTyped("");
    setNow(begin);
    setEndAt(begin + TIME_ATTACK.SECONDS * MS);
    setPhase(GAME_PHASES.PLAYING);
  };

  const item = queue[index % Math.max(1, queue.length)];
  const left = Math.max(0, Math.ceil((endAt - now) / MS));
  const multiplier = comboMultiplier(combo);
  const isHurry = left <= GAME_HURRY_SECONDS;

  const answer = (isCorrect: boolean, chosen: string | null) => {
    if (feedback || phase !== GAME_PHASES.PLAYING) return;
    const gained = isCorrect ? GAME_XP.CORRECT * multiplier : 0;
    setFeedback({ isCorrect, chosen, gained });
    setAnswered((value) => value + 1);
    if (isCorrect) {
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setCorrect((value) => value + 1);
      setCombo((value) => value + 1);
      setBestCombo((value) => Math.max(value, combo + 1));
    } else {
      setCombo(0);
      setEndAt((value) => value - TIME_ATTACK.WRONG_PENALTY_SECONDS * MS);
    }
    window.setTimeout(() => {
      setFeedback(null);
      setTyped("");
      setIndex((value) => value + 1);
    }, TIME_ATTACK.FEEDBACK_MS);
  };

  if (phase === GAME_PHASES.READY)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-8 rounded-card bg-tint-amber px-6 py-12 text-center">
        <span className="flex size-28 animate-scale-in items-center justify-center rounded-card bg-warning text-on-brand">
          <Icon icon={Timer} size="lg" className="size-12" />
        </span>
        <span className="flex max-w-xl flex-col gap-3">
          <span className="text-3xl font-semibold text-fg">{t("title")}</span>
          <span className="text-base text-fg-muted">{t("itemCount", { count: items.length })}</span>
        </span>
        <ul className="grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          {[
            { icon: Timer, text: t("ruleTime", { seconds: TIME_ATTACK.SECONDS }) },
            { icon: Zap, text: t("ruleCombo", { max: GAME_XP.MAX_MULTIPLIER }) },
            { icon: CircleMinus, text: t("rulePenalty", { penalty: TIME_ATTACK.WRONG_PENALTY_SECONDS }) },
          ].map((rule) => (
            <li
              key={rule.text}
              className="flex items-center gap-3 rounded-control bg-surface px-4 py-3 text-left"
            >
              <Icon icon={rule.icon} size="md" className="shrink-0 text-warning" />
              <span className="text-sm font-medium text-fg">{rule.text}</span>
            </li>
          ))}
        </ul>
        <span className="flex flex-col items-center gap-2">
          <Button variant="primary" size="lg" label={t("start")} isDisabled={!items.length} onClick={start} />
          {best ? <span className="text-sm text-fg-muted">{t("beat", { best })}</span> : null}
        </span>
      </div>
    );

  if (phase === GAME_PHASES.DONE) {
    const isRecord = score > 0 && score >= best;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-8 rounded-card bg-surface px-6 py-12 text-center">
        <span
          className={cn(
            "flex size-28 animate-scale-in items-center justify-center rounded-card",
            isRecord ? "bg-warning text-on-brand" : "bg-tint-mint text-success",
          )}
        >
          <Icon icon={Trophy} size="lg" className="size-12" />
        </span>
        <span className="flex flex-col gap-1">
          {isRecord ? (
            <span className="animate-rise text-base font-semibold text-warning">{t("newRecord")}</span>
          ) : null}
          <span className="text-6xl font-semibold text-fg tabular-nums">{score}</span>
          <span className="text-sm text-fg-muted">{t("finalScore")}</span>
        </span>
        <span className="grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: t("correct"), value: correct, tone: GAME_TONES.SUCCESS },
            { label: t("answered"), value: answered, tone: GAME_TONES.INFO },
            { label: t("bestCombo"), value: bestCombo, tone: GAME_TONES.WARNING },
            { label: t("xpEarned"), value: `+${score}`, tone: GAME_TONES.BRAND },
          ].map((stat) => (
            <span key={stat.label} className={cn("flex flex-col gap-1 rounded-control px-3 py-4", stat.tone)}>
              <span className="text-3xl font-semibold tabular-nums">{stat.value}</span>
              <span className="text-xs font-medium text-fg-muted">{stat.label}</span>
            </span>
          ))}
        </span>
        <Button variant="primary" size="lg" label={t("again")} onClick={start} />
      </div>
    );
  }

  if (!item) return null;
  const tileState = (id: string, isRight: boolean, idle: string) =>
    !feedback
      ? cn(idle, "hover:-translate-y-0.5")
      : isRight
        ? "border-success bg-tint-mint"
        : feedback.chosen === id
          ? "animate-wiggle border-danger bg-tint-rose"
          : "border-border bg-surface opacity-50";

  return (
    <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div
        className={cn(
          "flex min-h-96 flex-col gap-6 rounded-card border-2 bg-surface p-6 transition-colors duration-fast lg:p-10",
          !feedback ? "border-transparent" : feedback.isCorrect ? "border-success" : "border-danger",
        )}
      >
        <span className="flex items-center justify-between gap-3">
          <span className="rounded-control bg-surface-sunken px-2.5 py-1 text-xs font-semibold text-fg-muted">
            {tQuestion("number", { number: item.number })}
          </span>
          <span className="text-xs font-semibold text-fg-muted tabular-nums">
            {t("streakNow", { count: combo })}
          </span>
        </span>
        <span className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <span className="max-w-3xl text-2xl leading-snug font-semibold break-words whitespace-pre-wrap text-fg lg:text-3xl">
            {item.prompt}
          </span>
          {item.statement ? (
            <span className="max-w-3xl rounded-control bg-surface-sunken px-5 py-3 text-lg text-fg">
              {item.statement}
            </span>
          ) : null}
        </span>
        {item.kind === QUIZ_KINDS.TEXT ? (
          <span className="mx-auto flex w-full max-w-2xl flex-col gap-2">
            <span className="flex gap-2">
              <span className="min-w-0 flex-1">
                <TextInput
                  label={t("typeAnswer")}
                  isLabelHidden
                  size="lg"
                  placeholder={t("typeAnswer")}
                  value={typed}
                  onChange={setTyped}
                  onEnter={() => typed.trim() && answer(isTextCorrect(typed, item.answer), null)}
                />
              </span>
              <Button
                variant="primary"
                size="lg"
                label={t("submit")}
                isDisabled={!typed.trim() || Boolean(feedback)}
                onClick={() => answer(isTextCorrect(typed, item.answer), null)}
              />
            </span>
            {feedback && !feedback.isCorrect ? (
              <span className="text-center text-base font-semibold text-danger">
                {t("rightAnswer", { answer: item.answer ?? "" })}
              </span>
            ) : null}
          </span>
        ) : item.kind === QUIZ_KINDS.TRUTH ? (
          <span className="grid grid-cols-2 gap-3">
            {TRUTH_TILES.map((tile, slot) => {
              const option = item.options.find((candidate) => candidate.id === tile.id);
              const isRight = Boolean(option?.isCorrect);
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => answer(isRight, tile.id)}
                  className={cn(
                    "flex min-h-20 items-center justify-center gap-3 rounded-card border-2 px-4 text-lg font-semibold text-fg transition-[translate,background-color,opacity] duration-fast",
                    tileState(tile.id, isRight, tile.idle),
                  )}
                >
                  <span className={cn("flex size-9 items-center justify-center rounded-control", tile.mark)}>
                    <Icon icon={tile.icon} size="md" />
                  </span>
                  {tQuestion(TRUTH_LABEL[slot] ?? TRUTH_LABEL[0])}
                </button>
              );
            })}
          </span>
        ) : (
          <span className="grid gap-3 md:grid-cols-2">
            {item.options.map((option, slot) => {
              const tile = answerTile(slot);
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => answer(option.isCorrect, option.id)}
                  className={cn(
                    "flex min-h-20 items-center gap-4 rounded-card border-2 px-4 py-3 text-left text-base font-semibold text-fg transition-[translate,background-color,opacity] duration-fast",
                    tileState(option.id, option.isCorrect, tile.idle),
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-control",
                      tile.mark,
                    )}
                  >
                    <Icon icon={tile.icon} size="md" />
                  </span>
                  <span className="min-w-0 flex-1 break-words">{option.text}</span>
                  {feedback && option.isCorrect ? (
                    <Icon icon={Check} size="md" className="text-success" />
                  ) : null}
                </button>
              );
            })}
          </span>
        )}
      </div>

      <aside className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:content-start">
        <div className="col-span-2 flex items-center justify-center rounded-card bg-surface p-5 lg:col-span-1">
          <TimerRing
            value={left}
            max={TIME_ATTACK.SECONDS}
            drain={{ endAt, totalMs: TIME_ATTACK.SECONDS * MS, isRunning: true }}
            tone={isHurry ? GAME_TONES.TIMER_HURRY : GAME_TONES.TIMER_CALM}
            className={cn("size-40", isHurry && "animate-wiggle")}
          >
            <span
              className={cn(
                "text-5xl leading-none font-semibold tabular-nums",
                isHurry ? "text-danger" : "text-fg",
              )}
            >
              {left}
            </span>
            <span className="text-xs font-medium text-fg-muted">{t("secondsLeft")}</span>
          </TimerRing>
        </div>

        <div className="relative flex flex-col gap-1 rounded-card bg-surface p-5">
          <span className="text-xs font-semibold text-fg-muted">{t("scoreLabel")}</span>
          <span className="text-4xl font-semibold text-fg tabular-nums">{score}</span>
          {feedback?.gained ? (
            <span
              key={answered}
              className="absolute top-4 right-4 animate-rise rounded-control bg-success px-2 py-1 text-sm font-semibold text-on-brand"
            >
              {t("gain", { points: feedback.gained })}
            </span>
          ) : null}
          <span className="text-xs text-fg-muted tabular-nums">{t("tally", { correct, answered })}</span>
        </div>

        <div
          className={cn(
            "flex flex-col gap-3 rounded-card p-5 transition-colors duration-normal",
            multiplier > 1 ? "bg-warning text-on-brand" : "bg-surface text-fg",
          )}
        >
          <span className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Icon icon={Flame} size="md" className={multiplier > 1 ? "" : "text-fg-subtle"} />
              {t("comboLabel")}
            </span>
            <span key={multiplier} className="animate-scale-in text-3xl font-semibold tabular-nums">
              {t("combo", { multiplier })}
            </span>
          </span>
          <span className="flex gap-1.5">
            {Array.from({ length: GAME_XP.COMBO_STEP }, (_, step) => (
              <span
                key={step}
                className={cn(
                  "h-2.5 flex-1 rounded-control transition-colors duration-fast",
                  multiplier >= GAME_XP.MAX_MULTIPLIER || step < combo % GAME_XP.COMBO_STEP
                    ? multiplier > 1
                      ? "bg-surface"
                      : "bg-warning"
                    : multiplier > 1
                      ? "bg-brand-hover"
                      : "bg-surface-sunken",
                )}
              />
            ))}
          </span>
          <span className={cn("text-xs", multiplier > 1 ? "" : "text-fg-muted")}>
            {multiplier >= GAME_XP.MAX_MULTIPLIER
              ? t("comboMax")
              : t("comboNext", { count: GAME_XP.COMBO_STEP - (combo % GAME_XP.COMBO_STEP) })}
          </span>
        </div>
      </aside>
    </div>
  );
}
