"use client";

import { useContext } from "react";
import { TranslationShownContext } from "../translation/TranslationShown";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { isTypedKind, playableKind } from "@/entities/learning/videoPractice/exerciseRegistry";
import { addDays, studyDayOf } from "@/entities/learning/review/review.selectors";
import {
  EXERCISE_KINDS,
  EXERCISE_OUTCOMES,
  PRACTICE_REASONS,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import type {
  ExerciseOutcome,
  PracticeReason,
  PracticeSentence,
  PracticeSetItem,
} from "@/entities/learning/videoPractice/videoPractice.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import type { Locale } from "@/i18n/routing";
import { formatDate } from "@/shared/lib/format";
import { ExerciseAnswerPanel } from "../../practice/exercises/ExerciseAnswerPanel";
import { ExerciseView } from "../../practice/exercises/ExerciseView";
import type { SentenceAudio } from "../../practice/exercises/exercise.types";
import { formatMs } from "../shared/video.format";
import { InReviewNote } from "./InReviewNote";
import type { PracticeRound } from "./practice.types";
import type { SentencePractice } from "./useSentencePractice";

const REASON_BADGES: Record<PracticeReason, "purple" | "red" | "orange" | "blue"> = {
  [PRACTICE_REASONS.DUE]: "purple",
  [PRACTICE_REASONS.MISSED]: "red",
  [PRACTICE_REASONS.LEARNING]: "orange",
  [PRACTICE_REASONS.NEW]: "blue",
};

type Props = {
  round: PracticeRound;
  segments: readonly TranscriptSegment[];
  practice: SentencePractice;
  audioOf: (segment: TranscriptSegment) => SentenceAudio;
  showReadings: boolean;
  onChange: (round: PracticeRound) => void;
  onRestart: () => void;
  onClose: () => void;
};

/** One go at the sentences not known yet: each with why it is here, then what the go came to. */
export function PracticeRoundView(props: Props) {
  const { round, segments, practice, audioOf, showReadings, onChange, onRestart, onClose } = props;
  const t = useTranslations("videoPractice.set");
  const item = round.items[round.position];
  const segment = item ? segments[item.index] : undefined;

  if (!item || !segment) return <RoundResult {...{ round, segments, onRestart, onClose }} />;
  const total = round.items.length;
  return (
    <section aria-label={t("title")} className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <ProgressBar label={t("progress")} isLabelHidden value={round.position} max={total} />
        </div>
        <span className="shrink-0 text-xs text-fg-muted tabular-nums">
          {round.position + 1}/{total}
        </span>
        <Button size="sm" variant="ghost" label={t("stop")} onClick={onClose} />
      </div>
      <RoundItem
        key={round.position}
        item={item}
        startMs={segment.startMs}
        sentence={practice.toSentence(segment, item.index)}
        audio={audioOf(segment)}
        practice={practice}
        showReadings={showReadings}
        isLast={round.position === total - 1}
        onAnswered={(outcome) =>
          onChange({ ...round, outcomes: { ...round.outcomes, [round.position]: outcome } })
        }
        onNext={() => onChange({ ...round, position: round.position + 1 })}
      />
    </section>
  );
}

function RoundItem({
  item,
  startMs,
  sentence,
  audio,
  practice,
  showReadings,
  isLast,
  onAnswered,
  onNext,
}: {
  item: PracticeSetItem;
  startMs: number;
  sentence: PracticeSentence;
  audio: SentenceAudio;
  practice: SentencePractice;
  showReadings: boolean;
  isLast: boolean;
  onAnswered: (outcome: ExerciseOutcome) => void;
  onNext: () => void;
}) {
  const showsTranslation = useContext(TranslationShownContext);
  const t = useTranslations("videoPractice.set");
  const [outcome, setOutcome] = useState<ExerciseOutcome | null>(null);
  const reason = useReasonLabel(item, practice.now);
  return (
    <div className="flex min-w-0 flex-col gap-4 motion-safe:animate-fade-in">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={REASON_BADGES[item.reason]} label={reason} />
        <span className="font-mono text-xs text-fg-subtle">{formatMs(startMs)}</span>
      </div>
      <ExerciseView
        kind={
          practice.canType || !isTypedKind(item.kind)
            ? playableKind(item.kind, sentence)
            : EXERCISE_KINDS.LISTEN_REPEAT
        }
        check={practice.checkerFor(sentence)}
        blanks={item.blanks}
        sentence={sentence}
        audio={audio}
        isOneShot
        showReadings={showReadings}
        onResult={(result) => {
          setOutcome(result.outcome);
          onAnswered(result.outcome);
          practice.record(sentence, result);
        }}
      />
      {outcome ? (
        <ExerciseAnswerPanel
          sentence={sentence}
          translation={showsTranslation ? sentence.translation : ""}
          outcome={outcome}
          showReadings={showReadings}
        >
          {outcome === EXERCISE_OUTCOMES.MISSED && practice.hasCard(sentence) ? <InReviewNote /> : null}
        </ExerciseAnswerPanel>
      ) : null}
      <div className="flex justify-end">
        <Button
          variant={outcome ? "primary" : "ghost"}
          label={outcome ? (isLast ? t("finish") : t("next")) : t("skip")}
          onClick={onNext}
        />
      </div>
    </div>
  );
}

/** "You missed this yesterday" rather than a date, when the day is that close. */
function useReasonLabel({ reason, missedAt }: PracticeSetItem, now: string): string {
  const t = useTranslations("videoPractice.set.reasons");
  const locale = useLocale() as Locale;
  if (reason !== PRACTICE_REASONS.MISSED || !missedAt || !now) {
    return t(reason === PRACTICE_REASONS.MISSED ? PRACTICE_REASONS.LEARNING : reason);
  }
  const day = studyDayOf(missedAt);
  const today = studyDayOf(now);
  if (day === today) return t("missedToday");
  if (day === addDays(today, -1)) return t("missedYesterday");
  return t("missedOn", { date: formatDate(missedAt, locale) });
}

function RoundResult({
  round,
  segments,
  onRestart,
  onClose,
}: Pick<Props, "round" | "segments" | "onRestart" | "onClose">) {
  const t = useTranslations("videoPractice.set");
  const outcomes = Object.values(round.outcomes);
  const fine = outcomes.filter((outcome) => outcome === EXERCISE_OUTCOMES.FINE).length;
  const again = round.items.filter((_, index) => {
    const outcome = round.outcomes[index];
    return outcome !== undefined && outcome !== EXERCISE_OUTCOMES.FINE;
  });
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-canvas p-4 motion-safe:animate-fade-in">
      <div role="status">
        <h3 className="text-lg font-semibold text-fg">{t("doneTitle")}</h3>
        <p className="mt-1 text-sm text-fg-muted">{t("doneNote", { fine, total: outcomes.length })}</p>
      </div>
      {again.length ? (
        <div>
          <h4 className="text-sm font-medium text-fg">{t("missedTitle")}</h4>
          <ul className="mt-2 flex flex-col divide-y divide-border text-sm">
            {again.map((item) => (
              <li key={item.index} className="py-2 break-words">
                {segments[item.index]?.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" label={t("again")} onClick={onRestart} />
        <Button variant="secondary" label={t("close")} onClick={onClose} />
      </div>
    </section>
  );
}
