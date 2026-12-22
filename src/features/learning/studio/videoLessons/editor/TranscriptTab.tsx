"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { VIDEO_LESSON_LIMITS as LIMITS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  clearCueFlag,
  editCue,
  mergeWithNext,
  splitCue,
  toggleKeyCue,
} from "@/entities/instructor/videoLessons/videoLessons.editing";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { hasReadings } from "@/entities/learning/videoStudy/videoStudy.pronunciation";
import { PronunciationSwitch } from "@/features/learning/learner/practice/pronunciation/PronunciationSwitch";
import { usePronunciation } from "@/features/learning/learner/practice/pronunciation/usePronunciation";
import { CueEditForm } from "./CueEditForm";
import { EditorCueRow } from "./EditorCueRow";
import { CUE_FILTERS, isCueFilter, type CueFilter } from "./lessonEditor.constants";

type Props = {
  content: VideoLessonDraft;
  onChange: (content: VideoLessonDraft) => void;
  /** Index of the sentence the video is saying, or -1. */
  nowPlaying: number;
  onPlay: (index: number) => void;
};

/** Every sentence of the video: listen, tick the ones to practise, put right what the captions got wrong. */
export function TranscriptTab({ content, onChange, nowPlaying, onPlay }: Props) {
  const t = useTranslations("videoLessons.editor");
  const [filter, setFilter] = useState<CueFilter>(CUE_FILTERS.ALL),
    [editing, setEditing] = useState<number | null>(null);
  const [isReadingShown] = usePronunciation(content.language);
  const flagged = Object.keys(content.cueFlags).length;
  const isFull = content.keyCueIndexes.length >= LIMITS.KEY_SENTENCES;
  const counts: Record<CueFilter, number> = {
    all: content.cues.length,
    key: content.keyCueIndexes.length,
    review: flagged,
  };
  const shown = content.cues.flatMap((cue, index) => {
    const isKey = content.keyCueIndexes.includes(index);
    const flag = content.cueFlags[String(index)];
    // The row being edited stays put even when the edit takes away what the filter asks for.
    const isShown =
      index === editing ||
      filter === CUE_FILTERS.ALL ||
      (filter === CUE_FILTERS.KEY ? isKey : flag !== undefined);
    return isShown ? [{ cue, index, isKey, flag }] : [];
  });

  function finish(next: VideoLessonDraft) {
    onChange(next);
    setEditing(null);
  }

  return (
    <>
      <div className="flex min-w-0 flex-col gap-3 border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            size="sm"
            label={t("filterLabel")}
            value={filter}
            onChange={(value) => {
              if (isCueFilter(value)) setFilter(value);
              setEditing(null);
            }}
          >
            {Object.values(CUE_FILTERS).map((value) => (
              <SegmentedControlItem
                key={value}
                value={value}
                label={t(`filters.${value}`, { count: counts[value] })}
              />
            ))}
          </SegmentedControl>
          {content.cues.some((cue) => hasReadings(cue.pronunciation)) ? (
            <PronunciationSwitch language={content.language} />
          ) : null}
        </div>
        <p className="text-sm text-fg-muted">
          {isFull ? t("keysFull", { max: LIMITS.KEY_SENTENCES }) : t("keysNote")}
        </p>
      </div>
      {shown.length ? (
        <ul className="divide-y divide-border">
          {shown.map(({ cue, index, isKey, flag }) => (
            <li key={`${cue.startMs}-${index}`}>
              {index === editing ? (
                <CueEditForm
                  // Merging changes the sentence under the open form, which then starts from the new text.
                  key={cue.text}
                  cue={cue}
                  translation={content.translations[index] ?? ""}
                  hasNext={index < content.cues.length - 1}
                  onPlay={() => onPlay(index)}
                  onSave={(change) => finish(editCue(content, index, change))}
                  onMerge={(change) => onChange(mergeWithNext(editCue(content, index, change), index))}
                  onSplit={(change, position) =>
                    finish(splitCue(editCue(content, index, change), index, position))
                  }
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <EditorCueRow
                  cue={cue}
                  translation={content.translations[index] ?? ""}
                  language={content.language}
                  isKey={isKey}
                  isKeyLocked={!isKey && isFull}
                  flag={flag}
                  isPlaying={index === nowPlaying}
                  showReadings={isReadingShown}
                  onPlay={() => onPlay(index)}
                  onToggleKey={() => onChange(toggleKeyCue(content, index))}
                  onEdit={() => setEditing(index)}
                  onClearFlag={() => onChange(clearCueFlag(content, index))}
                />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-3 px-4 py-8">
          <p className="text-sm text-fg-muted">
            {t(filter === CUE_FILTERS.KEY ? "emptyKeys" : "emptyReview")}
          </p>
          <Button
            size="sm"
            variant="secondary"
            label={t("showAll")}
            onClick={() => setFilter(CUE_FILTERS.ALL)}
          />
        </div>
      )}
    </>
  );
}
