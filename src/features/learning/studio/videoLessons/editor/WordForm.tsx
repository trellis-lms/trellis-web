"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { lemmaOf } from "@/entities/learning/review/review.preview";
import { VIDEO_LESSON_LIMITS as LIMITS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { sentenceWith } from "@/entities/instructor/videoLessons/videoLessons.editing";
import type {
  VideoLessonDraft,
  VideoLessonWord,
} from "@/entities/instructor/videoLessons/videoLessons.types";

const FIELD_ERROR = "error" as const;

type Props = {
  content: VideoLessonDraft;
  /** Absent for a new word. */
  word?: VideoLessonWord;
  onSave: (word: Omit<VideoLessonWord, "id">) => void;
  onCancel: () => void;
};

/** The sentence follows the word by itself; the teacher only picks another when the word is in several. */
export function WordForm({ content, word, onSave, onCancel }: Props) {
  const t = useTranslations("videoLessons.editor");
  const [text, setText] = useState(word?.word ?? ""),
    [meaning, setMeaning] = useState(word?.meaning ?? ""),
    [chosen, setChosen] = useState<string | null>(word?.sentence ?? null);
  const sentences = [...new Set(content.cues.map((cue) => cue.text))];
  const sentence = chosen ?? sentenceWith(content, text) ?? null;
  // "passions" adds nothing to "passion": students would learn, and review, one word twice.
  const twin = content.vocabulary.find(
    (item) =>
      item.id !== word?.id &&
      text.trim() !== "" &&
      lemmaOf(item.word, content.language) === lemmaOf(text, content.language),
  );
  const canSave = Boolean(text.trim() && meaning.trim() && sentence && !twin);

  return (
    <form
      className="grid min-w-0 gap-3 bg-surface-sunken px-4 py-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave && sentence) onSave({ word: text.trim(), meaning: meaning.trim(), sentence });
      }}
    >
      <TextInput
        label={t("word")}
        width="100%"
        hasAutoFocus
        value={text}
        onChange={(value) => setText(value.slice(0, LIMITS.WORD))}
        status={twin ? { type: FIELD_ERROR, message: t("twin", { word: twin.word }) } : undefined}
      />
      <TextInput
        label={t("meaning")}
        width="100%"
        value={meaning}
        onChange={(value) => setMeaning(value.slice(0, LIMITS.MEANING))}
      />
      <div className="min-w-0 sm:col-span-2">
        <Selector
          label={t("wordSentence")}
          width="100%"
          placeholder={t("wordSentenceNone")}
          {...(sentence ? { value: sentence } : {})}
          onChange={(value: string) => setChosen(value)}
          options={sentences.map((value) => ({ value, label: value }))}
        />
      </div>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button size="sm" variant="ghost" label={t("cancel")} onClick={onCancel} />
        <Button size="sm" type="submit" variant="primary" label={t("done")} isDisabled={!canSave} />
      </div>
    </form>
  );
}
