"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { Locale } from "@/i18n/routing";
import { Plus, Sparkles, Trash2 } from "@/ui/icons/lucide";
import { findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { VIDEO_LESSON_LIMITS as LIMITS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { newWordId, suggestVocabulary } from "@/entities/instructor/videoLessons/videoLessons.drafts";
import type {
  VideoLessonDraft,
  VideoLessonWord,
} from "@/entities/instructor/videoLessons/videoLessons.types";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { formatMs } from "@/features/learning/learner/video/shared/video.format";

type Props = {
  draft: VideoLessonDraft;
  onChange: (draft: VideoLessonDraft) => void;
  onChangeVideo: () => void;
  onSave: () => void;
  error: string | null;
};

const SECTION_CLASS = "flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5";

/** Step two: name the lesson, pick the key sentences, and write the words to learn. */
export function LessonContentForm({ draft, onChange, onChangeVideo, onSave, error }: Props) {
  const t = useTranslations("videoLessons.editor"),
    locale = useLocale() as Locale;
  const glossary = findVideoFixture(draft.videoId)?.glossary ?? {};
  const keySentences = draft.keyCueIndexes.map((index) => draft.cues[index]?.text ?? "");
  const isFull = draft.keyCueIndexes.length >= LIMITS.KEY_SENTENCES;
  const suggestions = suggestVocabulary(draft, glossary, locale);
  const canSave = draft.title.trim().length > 0 && draft.keyCueIndexes.length > 0;

  function toggleCue(index: number, checked: boolean) {
    const keyCueIndexes = checked
      ? [...draft.keyCueIndexes, index].sort((a, b) => a - b)
      : draft.keyCueIndexes.filter((value) => value !== index);
    onChange({ ...draft, keyCueIndexes });
  }
  function updateWord(id: string, patch: Partial<VideoLessonWord>) {
    onChange({
      ...draft,
      vocabulary: draft.vocabulary.map((word) => (word.id === id ? { ...word, ...patch } : word)),
    });
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <p className="text-xs font-semibold text-fg-muted">{t("stepContent")}</p>
          <h1 className="mt-1 text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("contentDescription")}</p>
        </div>
        <span className="flex flex-wrap gap-2">
          <Button variant="secondary" label={t("changeVideo")} onClick={onChangeVideo} />
          <Button type="submit" variant="primary" label={t("save")} isDisabled={!canSave} />
        </span>
      </header>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <section className={`${SECTION_CLASS} sm:flex-row`}>
        <VideoThumbnail videoId={draft.videoId} durationSeconds={draft.durationSeconds} className="sm:w-64" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <TextInput
            label={t("lessonTitle")}
            value={draft.title}
            onChange={(title) => onChange({ ...draft, title })}
          />
          <p className="text-xs text-fg-muted">
            {t("cueCount", { count: draft.cues.length })}
            {draft.channel ? ` · ${draft.channel}` : ""}
          </p>
        </div>
      </section>

      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <section className={SECTION_CLASS} aria-labelledby="lesson-transcript">
          <div>
            <h2 id="lesson-transcript" className="text-lg font-semibold">
              {t("transcriptTitle")}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t("transcriptNote", { max: LIMITS.KEY_SENTENCES })}</p>
            <p className="mt-2 text-xs font-semibold">
              {t("keyCount", { count: draft.keyCueIndexes.length, max: LIMITS.KEY_SENTENCES })}
            </p>
          </div>
          <ul className="flex max-h-96 flex-col gap-1 overflow-y-auto">
            {draft.cues.map((cue, index) => {
              const checked = draft.keyCueIndexes.includes(index);
              return (
                <li
                  key={`${cue.startMs}-${index}`}
                  className={`rounded-control px-2 py-1.5 ${checked ? "bg-info-subtle" : ""}`}
                >
                  <CheckboxInput
                    size="sm"
                    label={cue.text}
                    description={formatMs(cue.startMs)}
                    value={checked}
                    isDisabled={!checked && isFull}
                    onChange={(value) => toggleCue(index, value)}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section className={SECTION_CLASS} aria-labelledby="lesson-words">
          <div>
            <h2 id="lesson-words" className="text-lg font-semibold">
              {t("vocabTitle")}
            </h2>
            <p className="mt-1 text-sm text-fg-muted">{t("vocabNote")}</p>
          </div>
          <span className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={Sparkles} size="sm" />}
              label={t("suggest", { count: suggestions.length })}
              isDisabled={!suggestions.length}
              onClick={() => onChange({ ...draft, vocabulary: [...draft.vocabulary, ...suggestions] })}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={Plus} size="sm" />}
              label={t("addWord")}
              isDisabled={!keySentences.length || draft.vocabulary.length >= LIMITS.WORDS}
              onClick={() =>
                onChange({
                  ...draft,
                  vocabulary: [
                    ...draft.vocabulary,
                    {
                      id: newWordId(draft.vocabulary),
                      word: "",
                      meaning: "",
                      sentence: keySentences[0] ?? "",
                    },
                  ],
                })
              }
            />
          </span>
          {draft.vocabulary.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {draft.vocabulary.map((word) => (
                <li key={word.id} className="grid min-w-0 gap-3 py-3 sm:grid-cols-2">
                  <TextInput
                    label={t("word")}
                    value={word.word}
                    onChange={(value) => updateWord(word.id, { word: value })}
                  />
                  <TextInput
                    label={t("meaning")}
                    value={word.meaning}
                    onChange={(value) => updateWord(word.id, { meaning: value })}
                  />
                  <span className="flex min-w-0 items-end gap-2 sm:col-span-2">
                    <span className="min-w-0 flex-1">
                      <Selector
                        label={t("sentence")}
                        value={word.sentence}
                        onChange={(value) => updateWord(word.id, { sentence: value })}
                        options={[...new Set([word.sentence, ...keySentences])]
                          .filter(Boolean)
                          .map((value) => ({ value, label: value }))}
                      />
                    </span>
                    <Button
                      variant="ghost"
                      icon={<Icon icon={Trash2} size="sm" />}
                      label={t("removeWord")}
                      isIconOnly
                      onClick={() =>
                        onChange({
                          ...draft,
                          vocabulary: draft.vocabulary.filter((item) => item.id !== word.id),
                        })
                      }
                    />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">
              {t(keySentences.length ? "noWords" : "pickSentencesFirst")}
            </p>
          )}
        </section>
      </div>
    </form>
  );
}
