"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, LazyMotion, MotionConfig, domAnimation, m } from "motion/react";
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
  type QuizItem,
  type QuizReply,
  type RaceReply,
  type RaceVerdict,
} from "@/entities/learning/examText/examText.games";
import { ApiError } from "@/shared/api/apiError";
import type { ErrorMessageMap } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { useCheckRequest } from "@/shared/hooks/useCheckRequest";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
import { Check, Flame, CircleMinus, Timer, Trophy, X, Zap } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { CELEBRATIONS, celebrate } from "./celebrate";
import {
  GAME_HURRY_SECONDS,
  GAME_MOTION,
  GAME_PHASES,
  GAME_REDUCED_MOTION,
  GAME_TICK_MS,
  RACE_COUNTDOWN,
  RECORD_DIGITS,
  type GamePhase,
} from "./games.constants";
import { answerTile, GAME_TONES, TRUTH_LABEL } from "./gameLook";
import { ColorBlocks } from "./ColorBlocks";
import { TimerRing } from "./TimerRing";

type Feedback = RaceVerdict & { chosen: string | null; gained: number };
const MS = 1000;
/** One colour per count, ending on the race colour: 3 · 2 · 1 · go. */
const COUNT_INKS = ["text-warning", "text-success", "text-info", "text-danger"] as const;
const TRUTH_TILES = [
  { id: TRUTH.TRUE, icon: Check, idle: "border-success bg-tint-mint", mark: "bg-success text-on-brand" },
  { id: TRUTH.FALSE, icon: X, idle: "border-danger bg-tint-rose", mark: "bg-danger text-on-danger" },
] as const;

/** The server's check of one reply. */
export type RaceCheck = (item: QuizItem) => (reply: QuizReply, signal: AbortSignal) => Promise<RaceVerdict>;

/** The server's score of a finished run; `onRetry` is set when sending it failed. */
export type RaceResult = {
  score: number | undefined;
  isSaving: boolean;
  onRetry?: (() => void) | undefined;
};

type RaceProps = {
  items: QuizItem[];
  best: number;
  check: RaceCheck;
  onFinish: (replies: RaceReply[], localScore: number) => void;
  /** The server's score of the finished run, where the run is sent to it. */
  result?: RaceResult | undefined;
  errorMessages: ErrorMessageMap;
  /** The caller keeps the score as XP; otherwise the end screen shows the best score instead. */
  awardsXp?: boolean;
};

/** `motion` is loaded with only its DOM animations, and follows the reader's reduced-motion setting. */
export function TimeAttackGame(props: RaceProps) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={GAME_REDUCED_MOTION}>
        <Race {...props} />
      </MotionConfig>
    </LazyMotion>
  );
}

function Race({ items, best, check, onFinish, result, errorMessages, awardsXp = false }: RaceProps) {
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
  const [count, setCount] = useState<number>(RACE_COUNTDOWN.FROM);
  const countdown = useRef<number[]>([]);
  // The countdown's timers outlive a render; leaving the game must not start a race behind it.
  useEffect(() => () => countdown.current.forEach((id) => window.clearTimeout(id)), []);
  const scoreRef = useRef(0);
  const replies = useRef<RaceReply[]>([]);
  /** Questions the server no longer has. */
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const playable = items.filter((candidate) => !gone.has(candidate.questionKey));
  const { isChecking, run } = useCheckRequest("", errorMessages);
  // Each question is a new card; the keyboard follows it instead of falling back to the page.
  const focusAnswer = useCallback((card: HTMLDivElement | null) => {
    card?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
  }, []);

  // The time a check took is given back.
  useEffect(() => {
    if (!isChecking) return;
    const startedAt = Date.now();
    return () => {
      setEndAt((value) => value + Date.now() - startedAt);
      setNow(Date.now());
    };
  }, [isChecking]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setPhase(GAME_PHASES.DONE);
    onFinish(replies.current, scoreRef.current);
  }, [onFinish]);

  // The countdown is a clock outside React: it ticks while a round runs and ends the round.
  useEffect(() => {
    // The clock stands still while the server checks an answer.
    if (phase !== GAME_PHASES.PLAYING || isChecking) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endAt) finish();
    }, GAME_TICK_MS);
    return () => window.clearInterval(timer);
  }, [phase, endAt, finish, isChecking]);

  // Nothing answered scores nothing and is not sent.
  const finalScore = result && answered > 0 ? result.score : score;
  const isRecord =
    phase === GAME_PHASES.DONE && finalScore !== undefined && finalScore > 0 && finalScore >= best;
  useEffect(() => {
    if (isRecord) void celebrate(CELEBRATIONS.RECORD);
  }, [isRecord]);

  const begin = () => {
    const begin = Date.now();
    finished.current = false;
    scoreRef.current = 0;
    replies.current = [];
    setQueue(shuffled(items).filter((candidate) => !gone.has(candidate.questionKey)));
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

  /** 3 · 2 · 1 · go, then the clock starts: nobody loses seconds finding the first question. */
  const start = () => {
    countdown.current.forEach((id) => window.clearTimeout(id));
    setCount(RACE_COUNTDOWN.FROM);
    setPhase(GAME_PHASES.COUNTDOWN);
    countdown.current = Array.from({ length: RACE_COUNTDOWN.FROM + 1 }, (_, step) =>
      window.setTimeout(
        () => (step < RACE_COUNTDOWN.FROM ? setCount(RACE_COUNTDOWN.FROM - step - 1) : begin()),
        (step + 1) * RACE_COUNTDOWN.STEP_MS,
      ),
    );
  };

  const item = queue[index % Math.max(1, queue.length)];
  const left = Math.max(0, Math.ceil((endAt - now) / MS));
  const multiplier = comboMultiplier(combo);
  const isHurry = left <= GAME_HURRY_SECONDS;

  /** The server says whether it was right, and the clock waits for it. */
  const answer = async (reply: QuizReply) => {
    if (!item || feedback || isChecking || phase !== GAME_PHASES.PLAYING) return;
    const send = check(item);
    let isGone = false;
    const verdict = await run(({ signal }) =>
      send(reply, signal).catch((error: unknown) => {
        isGone = ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND;
        throw error;
      }),
    );
    // After any other failed check the same question stays, to be answered again.
    if (verdict) settle(verdict, reply);
    else if (isGone) drop(item.questionKey);
  };

  /** Takes a deleted question out of the race, at no cost, and goes on with the one after it. */
  const drop = (questionKey: string) => {
    const kept = (candidate: QuizItem) => candidate.questionKey !== questionKey;
    setGone((current) => new Set(current).add(questionKey));
    replies.current = replies.current.filter((reply) => kept(reply.item));
    const remaining = queue.filter(kept);
    if (!remaining.length) return finish();
    const next = queue.slice(0, index % queue.length).filter(kept).length;
    setQueue(remaining);
    // Still counting up, so the next card is a new one.
    setIndex((Math.floor(index / queue.length) + 1) * remaining.length + next);
    setTyped("");
  };

  const settle = (verdict: RaceVerdict, reply: QuizReply) => {
    if (!item) return;
    const { isCorrect } = verdict;
    const chosen = reply.optionId;
    replies.current.push({ item, ...reply });
    const gained = isCorrect ? GAME_XP.CORRECT * multiplier : 0;
    setFeedback({ ...verdict, chosen, gained });
    setAnswered((value) => value + 1);
    if (isCorrect) {
      scoreRef.current += gained;
      setScore(scoreRef.current);
      setCorrect((value) => value + 1);
      setCombo((value) => value + 1);
      if (comboMultiplier(combo + 1) > multiplier) void celebrate(CELEBRATIONS.COMBO);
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

  if (phase === GAME_PHASES.READY) {
    const digits = String(Math.min(best, 10 ** RECORD_DIGITS - 1)).padStart(RECORD_DIGITS, "0");
    const rules = [
      {
        icon: Timer,
        text: t("ruleTime", { seconds: TIME_ATTACK.SECONDS }),
        ink: "text-warning",
      },
      {
        icon: Zap,
        text: t("ruleCombo", { max: GAME_XP.MAX_MULTIPLIER }),
        ink: "text-success",
      },
      {
        icon: CircleMinus,
        text: t("rulePenalty", { penalty: TIME_ATTACK.WRONG_PENALTY_SECONDS }),
        ink: "text-danger",
      },
    ];
    return (
      <div className="relative flex flex-1 flex-col items-center gap-6 overflow-hidden rounded-card bg-canvas px-5 py-8 text-center text-fg sm:px-8">
        <ColorBlocks />
        <m.span
          initial={{ opacity: 0, y: -GAME_MOTION.TILE_OFFSET }}
          animate={{ opacity: 1, y: 0 }}
          className="relative flex flex-col items-center gap-2"
        >
          <span className="flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-1 text-xs font-semibold text-fg-muted">
            <Icon icon={Timer} size="sm" />
            {t("itemCount", { count: playable.length })}
          </span>
          <span className="text-3xl font-semibold sm:text-4xl">{t("title")}</span>
        </m.span>

        <span className="relative flex flex-col items-center gap-2 rounded-card border border-border bg-surface px-5 py-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-fg-muted">
            <Icon icon={Trophy} size="sm" />
            {t("recordLabel")}
          </span>
          <span className="flex gap-1.5" aria-label={t("beat", { best })}>
            {[...digits].map((digit, slot) => (
              <m.span
                key={slot}
                aria-hidden
                initial={{ rotateX: 90, opacity: 0 }}
                animate={{ rotateX: 0, opacity: 1 }}
                transition={{ delay: GAME_MOTION.DIGIT_DELAY + slot * GAME_MOTION.TILE_STAGGER }}
                className="flex h-12 w-9 items-center justify-center rounded-control bg-surface-sunken text-3xl font-semibold text-fg tabular-nums"
              >
                {digit}
              </m.span>
            ))}
          </span>
        </span>

        <ol className="relative grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          {rules.map((rule, slot) => (
            <m.li
              key={rule.text}
              initial={{ rotateY: 90, opacity: 0 }}
              animate={{ rotateY: 0, opacity: 1 }}
              transition={{ delay: GAME_MOTION.RULE_DELAY + slot * GAME_MOTION.RULE_STAGGER }}
              className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 text-left text-fg"
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-control text-base font-semibold",
                  "bg-surface-sunken text-fg",
                )}
              >
                {slot + 1}
              </span>
              <span className="min-w-0 text-sm font-medium">{rule.text}</span>
              <Icon icon={rule.icon} size="sm" className={cn("ml-auto shrink-0", rule.ink)} />
            </m.li>
          ))}
        </ol>

        <m.span
          animate={{ scale: [...GAME_MOTION.BUMP] }}
          transition={{ duration: GAME_MOTION.PULSE, repeat: Infinity }}
          className="relative"
        >
          <Button
            variant="primary"
            size="lg"
            label={t("start")}
            isDisabled={!playable.length}
            onClick={start}
          />
        </m.span>
      </div>
    );
  }

  if (phase === GAME_PHASES.COUNTDOWN)
    return (
      <div
        role="status"
        className="relative flex min-h-80 flex-1 items-center justify-center overflow-hidden rounded-card bg-canvas"
      >
        <ColorBlocks />
        <AnimatePresence mode="popLayout">
          <m.span
            key={count}
            initial={{ scale: GAME_MOTION.COUNT_FROM, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: GAME_MOTION.COUNT_OUT, opacity: 0 }}
            transition={{ duration: GAME_MOTION.CARD }}
            className={cn("relative text-8xl font-semibold tabular-nums", COUNT_INKS[count] ?? COUNT_INKS[0])}
          >
            {count === 0 ? t("go") : count}
          </m.span>
        </AnimatePresence>
      </div>
    );

  if (phase === GAME_PHASES.DONE) {
    const shownScore = finalScore ?? "—";
    return (
      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 overflow-hidden rounded-card bg-canvas px-5 py-10 text-center sm:px-8">
        <ColorBlocks />
        <span className="relative flex w-full max-w-md animate-scale-in flex-col items-center gap-1 rounded-card border border-border bg-surface px-6 py-6">
          <span
            className={cn(
              "mb-2 flex size-14 items-center justify-center rounded-card bg-surface-sunken",
              isRecord ? "text-warning" : "text-fg-muted",
            )}
          >
            <Icon icon={Trophy} size="lg" />
          </span>
          {isRecord ? (
            <span className="animate-rise text-base font-semibold text-warning">{t("newRecord")}</span>
          ) : null}
          {result?.isSaving && finalScore === undefined ? (
            <LoadingRegion>
              <BlockSkeleton className="h-12 w-24" />
            </LoadingRegion>
          ) : (
            <span className="text-5xl font-semibold text-fg tabular-nums">{shownScore}</span>
          )}
          <span className="text-sm text-fg-muted">{t("finalScore")}</span>
        </span>
        <span className="relative grid w-full max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: t("correct"), value: correct, ink: GAME_TONES.INK_SUCCESS },
            { label: t("answered"), value: answered, ink: GAME_TONES.INK_INFO },
            { label: t("bestCombo"), value: bestCombo, ink: GAME_TONES.INK_WARNING },
            awardsXp
              ? { label: t("xpEarned"), value: `+${shownScore}`, ink: GAME_TONES.INK_BRAND }
              : { label: t("recordStat"), value: Math.max(best, finalScore ?? 0), ink: GAME_TONES.INK_BRAND },
          ].map((stat) => (
            <span
              key={stat.label}
              className="flex flex-col gap-1 rounded-card border border-border bg-surface px-3 py-4"
            >
              <span className={cn("text-3xl font-semibold tabular-nums", stat.ink)}>{stat.value}</span>
              <span className="text-xs font-medium text-fg-muted">{stat.label}</span>
            </span>
          ))}
        </span>
        <span className="relative flex flex-wrap justify-center gap-3">
          {result?.onRetry ? (
            <Button variant="secondary" size="lg" label={t("saveRetry")} onClick={result.onRetry} />
          ) : null}
          <Button
            variant="primary"
            size="lg"
            label={t("again")}
            isDisabled={!playable.length}
            onClick={start}
          />
        </span>
      </div>
    );
  }

  if (!item) return null;
  const isRightOption = (id: string) => Boolean(feedback?.rightOptionIds.includes(id));
  const tileState = (id: string, idle: string) =>
    !feedback
      ? cn(idle, "hover:-translate-y-0.5")
      : isRightOption(id)
        ? "border-success bg-tint-mint"
        : feedback.chosen === id
          ? "border-danger bg-tint-rose"
          : "border-border bg-surface opacity-50";
  // Tiles arrive in turn; the right one bumps once the answer is in.
  const tileMotion = (slot: number, isRight: boolean) => ({
    initial: { opacity: 0, y: GAME_MOTION.TILE_OFFSET },
    animate: feedback && isRight ? { opacity: 1, y: 0, scale: [...GAME_MOTION.BUMP] } : { opacity: 1, y: 0 },
    transition: { delay: feedback ? 0 : slot * GAME_MOTION.TILE_STAGGER },
  });

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex items-center gap-3 rounded-card bg-surface px-3 py-2 sm:gap-5 sm:px-4">
        <TimerRing
          value={left}
          max={TIME_ATTACK.SECONDS}
          drain={isChecking ? undefined : { endAt, totalMs: TIME_ATTACK.SECONDS * MS, isRunning: true }}
          tone={isHurry ? GAME_TONES.TIMER_HURRY : GAME_TONES.TIMER_CALM}
          className={cn("size-14", isHurry && "animate-wiggle")}
        >
          <span
            aria-label={t("secondsLeft")}
            className={cn(
              "text-lg leading-none font-semibold tabular-nums",
              isHurry ? "text-danger" : "text-fg",
            )}
          >
            {left}
          </span>
        </TimerRing>

        <span className="relative flex min-w-0 flex-col">
          <span className="text-xs font-semibold text-fg-muted">{t("scoreLabel")}</span>
          <m.span
            key={score}
            initial={{ scale: GAME_MOTION.SCORE_FROM }}
            animate={{ scale: 1 }}
            className="origin-left text-2xl leading-tight font-semibold text-fg tabular-nums"
          >
            {score}
          </m.span>
          {feedback?.gained ? (
            <span
              key={answered}
              className="absolute -top-1 left-full ml-1 animate-rise rounded-control bg-success px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-on-brand"
            >
              {t("gain", { points: feedback.gained })}
            </span>
          ) : null}
        </span>

        <span
          className={cn(
            "ml-auto flex items-center gap-2 rounded-control bg-surface-sunken px-3 py-1.5 transition-colors duration-normal",
            multiplier > 1 ? "text-warning" : "text-fg",
          )}
        >
          <Icon icon={Flame} size="sm" className={multiplier > 1 ? "fill-current" : "text-fg-subtle"} />
          <m.span
            key={multiplier}
            initial={{ scale: GAME_MOTION.SCORE_FROM }}
            animate={{ scale: 1 }}
            className="text-lg leading-none font-semibold tabular-nums"
          >
            {t("combo", { multiplier })}
          </m.span>
          <span className="hidden gap-1 sm:flex" aria-hidden>
            {Array.from({ length: GAME_XP.COMBO_STEP }, (_, step) => (
              <span
                key={step}
                className={cn(
                  "h-1.5 w-4 rounded-control transition-colors duration-fast",
                  multiplier >= GAME_XP.MAX_MULTIPLIER || step < combo % GAME_XP.COMBO_STEP
                    ? "bg-warning"
                    : "bg-border",
                )}
              />
            ))}
          </span>
        </span>
        <span className="hidden text-xs text-fg-muted tabular-nums md:inline">
          {t("tally", { correct, answered })}
        </span>
      </div>

      <span role="status" className="sr-only">
        {feedback ? t(feedback.isCorrect ? "rightMark" : "wrongMark") : ""}
      </span>

      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={index}
          initial={{ opacity: 0, x: GAME_MOTION.CARD_OFFSET }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -GAME_MOTION.CARD_OFFSET }}
          transition={{ duration: GAME_MOTION.CARD }}
        >
          <m.div
            ref={focusAnswer}
            animate={feedback && !feedback.isCorrect ? { x: [...GAME_MOTION.SHAKE] } : { x: 0 }}
            transition={{ duration: GAME_MOTION.SHAKE_DURATION }}
            className={cn(
              "flex min-h-72 flex-col gap-5 rounded-card border-2 bg-surface p-5 transition-colors duration-fast lg:p-8",
              !feedback ? "border-transparent" : feedback.isCorrect ? "border-success" : "border-danger",
            )}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="rounded-control bg-surface-sunken px-2.5 py-1 text-xs font-semibold text-fg-muted">
                {tQuestion("number", { number: item.number })}
              </span>
              <span className="text-xs font-semibold text-fg-muted tabular-nums">
                {multiplier >= GAME_XP.MAX_MULTIPLIER
                  ? t("comboMax")
                  : t("comboNext", { count: GAME_XP.COMBO_STEP - (combo % GAME_XP.COMBO_STEP) })}
              </span>
            </span>
            <span className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <span className="max-w-3xl text-xl leading-snug font-semibold break-words whitespace-pre-wrap text-fg lg:text-2xl">
                <MathText text={item.prompt} />
              </span>
              {item.statement ? (
                <span className="max-w-3xl rounded-control bg-surface-sunken px-4 py-2.5 text-base text-fg">
                  <MathText text={item.statement} />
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
                      placeholder={t("typeAnswer")}
                      value={typed}
                      onChange={setTyped}
                      onEnter={() => typed.trim() && void answer({ optionId: null, typed })}
                    />
                  </span>
                  <Button
                    variant="primary"
                    label={t("submit")}
                    isDisabled={!typed.trim() || Boolean(feedback)}
                    isLoading={isChecking}
                    onClick={() => void answer({ optionId: null, typed })}
                  />
                </span>
                {feedback && !feedback.isCorrect && feedback.answer !== null ? (
                  <m.span
                    initial={{ opacity: 0, y: -GAME_MOTION.TILE_OFFSET }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center text-sm font-semibold text-danger"
                  >
                    {t("rightAnswer", { answer: feedback.answer ?? "" })}
                  </m.span>
                ) : null}
              </span>
            ) : item.kind === QUIZ_KINDS.TRUTH ? (
              <span className="grid grid-cols-2 gap-3">
                {TRUTH_TILES.map((tile, slot) => {
                  const isRight = isRightOption(tile.id);
                  return (
                    <m.button
                      key={tile.id}
                      type="button"
                      {...tileMotion(slot, isRight)}
                      whileTap={feedback ? undefined : { scale: 0.96 }}
                      disabled={isChecking}
                      onClick={() => void answer({ optionId: tile.id, typed: null })}
                      className={cn(
                        "flex min-h-16 items-center justify-center gap-3 rounded-card border-2 px-4 text-base font-semibold text-fg transition-[translate,background-color,opacity] duration-fast disabled:animate-pulse",
                        tileState(tile.id, tile.idle),
                      )}
                    >
                      <span
                        className={cn("flex size-8 items-center justify-center rounded-control", tile.mark)}
                      >
                        <Icon icon={tile.icon} size="sm" />
                      </span>
                      {tQuestion(TRUTH_LABEL[slot] ?? TRUTH_LABEL[0])}
                    </m.button>
                  );
                })}
              </span>
            ) : (
              <span className="grid gap-3 md:grid-cols-2">
                {item.options.map((option, slot) => {
                  const tile = answerTile(slot);
                  return (
                    <m.button
                      key={option.id}
                      type="button"
                      {...tileMotion(slot, isRightOption(option.id))}
                      whileTap={feedback ? undefined : { scale: 0.96 }}
                      disabled={isChecking}
                      onClick={() => void answer({ optionId: option.id, typed: null })}
                      className={cn(
                        "flex min-h-14 items-center gap-3 rounded-card border-2 px-3 py-2.5 text-left text-sm font-semibold text-fg transition-[translate,background-color,opacity] duration-fast disabled:animate-pulse sm:text-base",
                        tileState(option.id, tile.idle),
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-control",
                          tile.mark,
                        )}
                      >
                        <Icon icon={tile.icon} size="sm" />
                      </span>
                      <span className="min-w-0 flex-1 break-words">
                        <MathText text={option.text} />
                      </span>
                      {isRightOption(option.id) ? (
                        <Icon icon={Check} size="md" className="text-success" />
                      ) : null}
                    </m.button>
                  );
                })}
              </span>
            )}
          </m.div>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
