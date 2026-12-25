"use client";
import { useTranslations } from "next-intl";
import { LIVE_PHASES as P, LIVE_QUESTION_KINDS as K } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveHostRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";
import { LIVE_SCALES, promptSize } from "@/features/learning/shared/liveChallenge/liveLook";
import { LiveOptions } from "@/features/learning/shared/liveChallenge/LiveOptions";
import { LiveVoided } from "@/features/learning/shared/liveChallenge/LiveVoided";
import { LiveTimer } from "@/features/learning/shared/liveChallenge/LiveTimer";
import { MathText } from "@/features/learning/shared/math/MathText";
import { cn } from "@/ui/lib/cn";

/** The question as the teacher follows it: no right answer before the close, in case this page is projected. */
export function LiveHostQuestion({ room, now }: { room: LiveHostRoom; now: number }) {
  const t = useTranslations("liveChallenge.host"),
    tQuestion = useTranslations("liveChallenge.question");
  const { question, reveal, phase } = room;
  if (!question) return null;
  const isPreparing = phase === P.PREPARE;
  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col gap-6 overflow-hidden p-5 lg:overflow-y-auto xl:p-8">
      {isPreparing ? <ColorBlocks /> : null}
      <div className="relative space-y-2">
        <p className="flex flex-wrap justify-between gap-x-3 text-sm font-medium text-fg-muted">
          <span>
            {tQuestion("counter", { number: room.position + 1, total: room.questionCount })}
            {question.kind === K.MULTIPLE ? ` · ${tQuestion("multiple")}` : ""}
          </span>
          {isPreparing || phase === P.CLOSING ? <span>{t(isPreparing ? "preparing" : "saving")}</span> : null}
        </p>
        <QuestionTrack position={room.position} count={room.questionCount} />
      </div>
      <div
        className={cn(
          "relative flex items-center justify-between gap-6",
          isPreparing && "flex-1 justify-center text-center",
        )}
      >
        <h2
          className={cn(
            "max-w-4xl min-w-0 font-semibold text-balance break-words",
            promptSize(question.prompt, LIVE_SCALES.DESK),
          )}
        >
          <MathText text={question.prompt} />
        </h2>
        {reveal || isPreparing ? null : (
          <LiveTimer
            question={question}
            now={now}
            isRunning={phase === P.OPEN}
            className="size-20 shrink-0 xl:size-28"
            numberClassName="text-2xl xl:text-4xl"
          />
        )}
      </div>
      {room.isVoided ? <LiveVoided /> : null}
      {isPreparing ? null : (
        <LiveOptions
          question={question}
          scale={LIVE_SCALES.DESK}
          reveal={reveal}
          answeredCount={room.answeredCount}
          className="flex-1 auto-rows-fr"
        />
      )}
    </div>
  );
}

/** How far the game is, a step a question. The counter next to it says the same in words. */
function QuestionTrack({ position, count }: { position: number; count: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {Array.from({ length: count }, (_, step) => (
        <span
          key={step}
          className={cn(
            "h-1.5 min-w-0 flex-1 rounded-control",
            step <= position ? "bg-brand" : "bg-surface-sunken",
          )}
        />
      ))}
    </span>
  );
}
