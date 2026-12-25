"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { Locale } from "@/i18n/routing";
import { VIDEO_LESSON_LIMITS as LIMITS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { newWordId, suggestVocabulary } from "@/entities/instructor/videoLessons/videoLessons.drafts";
import type { TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { Pencil, Play, Plus, Sparkles, Trash2 } from "@/ui/icons/lucide";
import { WordForm } from "./WordForm";

const NEW_WORD = "new";

type Props = {
  content: VideoLessonDraft;
  /** Words of this video with their meanings, to suggest from; absent when nobody knows any. */
  glossary?: TranscriptView["glossary"] | undefined;
  onChange: (content: VideoLessonDraft) => void;
  onPlay: (index: number) => void;
};

/** The words to learn. Suggestions are already in the list: drop what is not needed, add what is missing. */
export function VocabularyTab({ content, glossary, onChange, onPlay }: Props) {
  const t = useTranslations("videoLessons.editor"),
    locale = useLocale() as Locale;
  const [editing, setEditing] = useState<string | null>(null);
  const suggestions = glossary ? suggestVocabulary(content, glossary, locale) : [];
  const isFull = content.vocabulary.length >= LIMITS.WORDS;
  const setWords = (vocabulary: VideoLessonDraft["vocabulary"]) => onChange({ ...content, vocabulary });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <p className="min-w-0 flex-1 basis-60 text-sm text-fg-muted">
          {isFull ? t("wordsFull", { max: LIMITS.WORDS }) : t("wordsNote")}
        </p>
        <span className="flex flex-wrap gap-2">
          {suggestions.length ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={Sparkles} size="sm" />}
              label={t("suggest", { count: suggestions.length })}
              onClick={() => setWords([...content.vocabulary, ...suggestions])}
            />
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            icon={<Icon icon={Plus} size="sm" />}
            label={t("addWord")}
            isDisabled={isFull || editing === NEW_WORD}
            onClick={() => setEditing(NEW_WORD)}
          />
        </span>
      </div>
      {editing === NEW_WORD ? (
        <div className="border-b border-border">
          <WordForm
            content={content}
            onCancel={() => setEditing(null)}
            onSave={(word) => {
              setWords([{ ...word, id: newWordId(content.vocabulary) }, ...content.vocabulary]);
              setEditing(null);
            }}
          />
        </div>
      ) : null}
      {content.vocabulary.length ? (
        <ul className="divide-y divide-border">
          {content.vocabulary.map((word) => {
            const cueIndex = content.cues.findIndex((cue) => cue.text === word.sentence);
            return (
              <li key={word.id}>
                {editing === word.id ? (
                  <WordForm
                    content={content}
                    word={word}
                    onCancel={() => setEditing(null)}
                    onSave={(next) => {
                      setWords(
                        content.vocabulary.map((item) =>
                          item.id === word.id ? { ...next, id: word.id } : item,
                        ),
                      );
                      setEditing(null);
                    }}
                  />
                ) : (
                  <div className="flex min-w-0 items-start gap-2 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words">
                        <span className="font-semibold" lang={content.language}>
                          {word.word}
                        </span>
                        <span className="text-fg-muted"> · {word.meaning}</span>
                      </p>
                      {cueIndex >= 0 ? (
                        <button
                          type="button"
                          onClick={() => onPlay(cueIndex)}
                          className="hover:text-accent mt-1 flex min-w-0 items-start gap-1.5 rounded-control text-left text-sm break-words text-fg-muted"
                        >
                          <span className="mt-1 shrink-0">
                            <Icon icon={Play} size="xsm" />
                          </span>
                          <span lang={content.language}>{word.sentence}</span>
                        </button>
                      ) : (
                        <p className="mt-1 text-sm break-words text-fg-muted">{word.sentence}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      icon={<Icon icon={Pencil} size="sm" />}
                      label={t("editWord", { word: word.word })}
                      onClick={() => setEditing(word.id)}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      isIconOnly
                      icon={<Icon icon={Trash2} size="sm" />}
                      label={t("removeWord", { word: word.word })}
                      onClick={() => setWords(content.vocabulary.filter((item) => item.id !== word.id))}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-8 text-sm text-fg-muted">{t("noWords")}</p>
      )}
    </>
  );
}
