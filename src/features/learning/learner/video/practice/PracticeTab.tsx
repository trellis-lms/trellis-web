"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import {
  EXERCISE_ORDER,
  VIDEO_EXERCISE_KINDS,
  isTypedKind,
} from "@/entities/learning/videoPractice/exerciseRegistry";
import {
  EXERCISE_KINDS,
  EXERCISE_NEEDS,
  EXERCISE_OUTCOMES,
} from "@/entities/learning/videoPractice/videoPractice.constants";
import type {
  ExerciseKind,
  ExerciseOutcome,
  ExerciseResult,
} from "@/entities/learning/videoPractice/videoPractice.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import { BookmarkCheck, BookmarkPlus, Ear, Keyboard, Mic, PenLine } from "@/ui/icons/lucide";
import { ExerciseView } from "../../practice/exercises/ExerciseView";
import type { SentenceAudio } from "../../practice/exercises/exercise.types";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { SavedSentencesPanel } from "../lesson/SavedSentencesPanel";
import type { SavedSentence } from "../lesson/savedSentences";
import { recordingKey } from "../shared/recordingCache";
import { InReviewNote } from "./InReviewNote";
import { MasteryCard } from "./MasteryCard";
import { PracticeRoundView } from "./PracticeRoundView";
import { SAVED_SENTENCES, type PracticeChoice, type PracticeRound } from "./practice.types";
import { SentenceNav } from "./SentenceNav";
import type { SentencePractice } from "./useSentencePractice";

const KIND_ICONS = {
  [EXERCISE_KINDS.LISTEN_REPEAT]: Ear,
  [EXERCISE_KINDS.SHADOWING]: Mic,
  [EXERCISE_KINDS.DICTATION]: Keyboard,
  [EXERCISE_KINDS.CLOZE]: PenLine,
} as const satisfies Record<ExerciseKind, unknown>;
const CHOICES: readonly PracticeChoice[] = [...EXERCISE_ORDER, SAVED_SENTENCES];

type Props = {
  videoId: string;
  practice: SentencePractice;
  segments: readonly TranscriptSegment[];
  index: number;
  rate: number;
  showReadings: boolean;
  choice: PracticeChoice;
  round: PracticeRound | null;
  savedSentences: readonly SavedSentence[];
  isSaved: boolean;
  onChoice: (choice: PracticeChoice) => void;
  onRound: (round: PracticeRound | null) => void;
  onMove: (delta: number) => void;
  /** Left out where sentences cannot be saved; the saved-sentence practice goes with it. */
  onToggleSave: (() => void) | undefined;
  onRemoveSaved: (sentence: SavedSentence) => void;
  onSeek: (startMs: number) => void;
  /** False for a translated track: its sentences are read by the browser's voice. */
  isSpokenInVideo: boolean;
  onPlaySentence: (sentence: TranscriptSegment, plays: number) => void;
  /** An answer on a sentence of the transcript, for the numbers of this visit. */
  onAnswered: (index: number, result: ExerciseResult) => void;
};

/** Practising the video sentence by sentence: what is left to learn, then any sentence in any way. */
export function PracticeTab(props: Props) {
  const { videoId, practice, segments, index, rate, showReadings, round, isSaved } = props;
  const choice =
    !practice.canType && props.choice !== SAVED_SENTENCES && isTypedKind(props.choice)
      ? EXERCISE_KINDS.LISTEN_REPEAT
      : props.choice;
  const segment = segments[index];
  const t = useTranslations("videoPractice");
  const audioOf = (sentence: TranscriptSegment): SentenceAudio => ({
    play: (plays) => props.onPlaySentence(sentence, plays),
    rate,
  });
  const startRound = () => props.onRound({ items: practice.buildRound(), position: 0, outcomes: {} });

  if (round)
    return (
      <PracticeRoundView
        round={round}
        segments={segments}
        practice={practice}
        audioOf={audioOf}
        showReadings={showReadings}
        onChange={props.onRound}
        onRestart={startRound}
        onClose={() => props.onRound(null)}
      />
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {practice.isTracked && segments.length ? (
        <MasteryCard
          known={practice.knownCount}
          learning={practice.learningCount}
          total={segments.length}
          onStart={startRound}
        />
      ) : null}
      <PracticePicker
        choice={choice}
        canType={practice.canType}
        isSaved={isSaved}
        canSave={segment !== undefined && choice !== SAVED_SENTENCES}
        onChoice={props.onChoice}
        onToggleSave={props.onToggleSave}
      />
      {props.isSpokenInVideo ? null : <p className="text-sm text-fg-muted">{t("readAloud")}</p>}
      {choice === SAVED_SENTENCES ? (
        <SavedSentencesPanel
          videoId={videoId}
          sentences={props.savedSentences}
          audioOf={audioOf}
          piecesOf={(sentence) =>
            segments.find((candidate) => candidate.startMs === sentence.startMs)?.pieces
          }
          onAnswered={(sentence, result) => {
            const at = segments.findIndex((candidate) => candidate.startMs === sentence.startMs);
            practice.record(practice.toSentence(sentence, Math.max(at, 0), sentence.translation), result);
          }}
          checkerFor={
            practice.canType
              ? (sentence) => {
                  const at = segments.findIndex((candidate) => candidate.startMs === sentence.startMs);
                  return practice.checkerFor(
                    practice.toSentence(sentence, Math.max(at, 0), sentence.translation),
                  );
                }
              : undefined
          }
          onSeek={props.onSeek}
          onRemove={props.onRemoveSaved}
        />
      ) : segment ? (
        <>
          <SentenceNav
            index={index}
            total={segments.length}
            startMs={segment.startMs}
            onMove={props.onMove}
          />
          <FreeExercise
            key={`${choice}:${segment.startMs}`}
            kind={choice}
            segment={segment}
            index={index}
            audio={audioOf(segment)}
            practice={practice}
            showReadings={showReadings}
            hasNext={index < segments.length - 1}
            recordingKey={recordingKey(videoId, segment.startMs)}
            onNext={() => props.onMove(1)}
            onAnswered={props.onAnswered}
          />
        </>
      ) : null}
    </div>
  );
}

function PracticePicker({
  choice,
  canType,
  isSaved,
  canSave,
  onChoice,
  onToggleSave,
}: {
  choice: PracticeChoice;
  canType: boolean;
  isSaved: boolean;
  canSave: boolean;
  onChoice: (choice: PracticeChoice) => void;
  onToggleSave: (() => void) | undefined;
}) {
  const t = useTranslations("videoPractice"),
    tRow = useTranslations("videoStudy.transcript");
  const { isDetected, canRecordVoice } = useStudyCapabilities();
  const lacksMicrophone = isDetected && !canRecordVoice;
  const offered = CHOICES.filter((value) =>
    value === SAVED_SENTENCES ? onToggleSave !== undefined : canType || !isTypedKind(value),
  );
  const options = offered.map((value) => {
    const isBlocked =
      value !== SAVED_SENTENCES &&
      lacksMicrophone &&
      VIDEO_EXERCISE_KINDS[value].needs.includes(EXERCISE_NEEDS.MICROPHONE);
    return {
      value,
      label: t(`modes.${value}.label`),
      description: isBlocked ? t("noMicrophone") : t(`modes.${value}.note`),
      icon: value === SAVED_SENTENCES ? BookmarkCheck : KIND_ICONS[value],
      disabled: isBlocked,
    };
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="min-w-0 flex-1 basis-56">
        <Selector
          label={t("modes.label")}
          isLabelHidden
          width="100%"
          value={choice}
          options={options}
          onChange={(value) => {
            const next = CHOICES.find((candidate) => candidate === value);
            if (next) onChoice(next);
          }}
        />
      </div>
      {canSave && onToggleSave ? (
        <Button
          variant={isSaved ? "secondary" : "ghost"}
          icon={<Icon icon={isSaved ? BookmarkCheck : BookmarkPlus} size="sm" />}
          label={isSaved ? tRow("unsaveSentence") : tRow("saveSentence")}
          onClick={onToggleSave}
        />
      ) : null}
    </div>
  );
}

function FreeExercise({
  kind,
  segment,
  index,
  audio,
  practice,
  showReadings,
  hasNext,
  recordingKey: takeKey,
  onNext,
  onAnswered,
}: {
  kind: ExerciseKind;
  segment: TranscriptSegment;
  index: number;
  audio: SentenceAudio;
  practice: SentencePractice;
  showReadings: boolean;
  hasNext: boolean;
  recordingKey: string;
  onNext: () => void;
  onAnswered: Props["onAnswered"];
}) {
  const t = useTranslations("videoPractice.nav");
  const [outcome, setOutcome] = useState<ExerciseOutcome | null>(null);
  const sentence = practice.toSentence(segment, index);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ExerciseView
        kind={kind}
        sentence={sentence}
        audio={audio}
        showReadings={showReadings}
        recordingKey={takeKey}
        check={practice.checkerFor(sentence)}
        onResult={(result) => {
          setOutcome(result.outcome);
          onAnswered(index, result);
          practice.record(sentence, result);
        }}
      />
      {outcome === EXERCISE_OUTCOMES.MISSED && practice.hasCard(sentence) ? <InReviewNote /> : null}
      {outcome && hasNext ? (
        <div className="flex justify-end">
          <Button variant="primary" label={t("next")} onClick={onNext} />
        </div>
      ) : null}
    </div>
  );
}
