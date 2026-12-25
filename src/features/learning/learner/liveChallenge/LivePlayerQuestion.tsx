"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LIVE_PHASES as P, LIVE_QUESTION_KINDS as K } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LivePlayerRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { LIVE_SCALES, promptSize } from "@/features/learning/shared/liveChallenge/liveLook";
import { LiveOptions } from "@/features/learning/shared/liveChallenge/LiveOptions";
import { LiveTimer } from "@/features/learning/shared/liveChallenge/LiveTimer";
import { MathText } from "@/features/learning/shared/math/MathText";
import type { Locale } from "@/i18n/routing";
import { formatNumber } from "@/shared/lib/format";
import { CircleCheck, Send } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

type Props = {
  room: LivePlayerRoom;
  question: NonNullable<LivePlayerRoom["question"]>;
  now: number;
  onAnswer: (choices: readonly string[]) => void;
};

/** One question to answer once: a tap sends a single choice, several choices are sent together. */
export function LivePlayerQuestion({ room, question, now, onAnswer }: Props) {
  const t = useTranslations("liveChallenge"),
    locale = useLocale() as Locale;
  const [ticked, setTicked] = useState<readonly string[]>([]);
  const isMany = question.kind === K.MULTIPLE,
    isOpen = room.phase === P.OPEN,
    canAnswer = isOpen && !room.answer;
  const pick = (id: string) => {
    if (!isMany) onAnswer([id]);
    else setTicked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  };
  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-fg-muted">
          {t("question.counter", { number: room.position + 1, total: room.questionCount })}
          <span className="block text-base font-semibold text-fg tabular-nums">
            {t("board.points", { points: formatNumber(room.me?.points ?? 0, locale) })}
          </span>
        </span>
        {room.phase === P.PREPARE ? null : (
          <LiveTimer
            question={question}
            now={now}
            isRunning={isOpen}
            className="size-16"
            numberClassName="text-xl"
          />
        )}
      </div>
      <div className={cn("space-y-2", room.phase === P.PREPARE && "my-auto animate-scale-in text-center")}>
        {room.phase === P.PREPARE ? (
          <p className="font-medium text-fg-brand">{t("question.getReady")}</p>
        ) : isMany ? (
          <p className="text-sm font-medium text-fg-brand">{t("question.multiple")}</p>
        ) : null}
        <h1 className={cn("font-semibold break-words", promptSize(question.prompt, LIVE_SCALES.PHONE))}>
          <MathText text={question.prompt} />
        </h1>
      </div>
      <LiveOptions
        question={question}
        scale={LIVE_SCALES.PHONE}
        reveal={null}
        chosen={room.answer ?? ticked}
        onPick={canAnswer ? pick : undefined}
      />
      {canAnswer && isMany ? (
        <div className="sticky bottom-3 mt-auto flex flex-col rounded-card border border-border bg-surface p-3">
          <Button
            variant="primary"
            size="lg"
            className="w-full sm:w-auto sm:min-w-56 sm:self-center"
            label={t("play.submit")}
            isDisabled={!ticked.length}
            onClick={() => onAnswer(ticked)}
          />
        </div>
      ) : null}
      <div role="status" className="mt-auto">
        {room.answer ? (
          <p className="flex items-center gap-3 rounded-card border border-border bg-surface p-4">
            <Icon
              icon={room.isAnswerStored ? CircleCheck : Send}
              size="lg"
              className="shrink-0 text-fg-brand"
            />
            <span>
              <span className="block font-semibold">
                {t(room.isAnswerStored ? "play.received" : "play.sending")}
              </span>
              <span className="block text-sm text-fg-muted">
                {t(room.isAnswerStored ? "play.receivedNote" : "play.sendingNote")}
              </span>
            </span>
          </p>
        ) : room.isAnswerLate ? (
          <p className="rounded-card border border-border bg-surface p-4 font-medium">{t("play.late")}</p>
        ) : room.phase === P.CLOSING ? (
          <p className="rounded-card border border-border bg-surface p-4 font-medium">{t("play.saving")}</p>
        ) : null}
      </div>
    </div>
  );
}
