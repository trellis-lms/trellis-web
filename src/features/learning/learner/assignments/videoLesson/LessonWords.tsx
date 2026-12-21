"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { VideoLessonWord } from "@/entities/instructor/videoLessons/videoLessons.types";
import { BookmarkCheck, BookmarkPlus, Volume2 } from "@/ui/icons/lucide";
import { speak } from "@/shared/lib/speech";
import { cn } from "@/ui/lib/cn";
import { PANEL_CLASS } from "./videoLessonWork.constants";

type Props = {
  title: string;
  words: readonly VideoLessonWord[];
  language: string;
  savedIds: readonly string[];
  /** Absent before the lesson opens: the words can be read, not kept yet. */
  onToggle?: (wordId: string) => void;
  /** The sentence is already on screen. */
  isSentenceHidden?: boolean;
  className?: string;
};

export function LessonWords({
  title,
  words,
  language,
  savedIds,
  onToggle,
  isSentenceHidden = false,
  className,
}: Props) {
  const t = useTranslations("videoLessons.student");
  return (
    <section className={cn(PANEL_CLASS, className)}>
      <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">{title}</h2>
      {words.length ? (
        <ul className="divide-y divide-border">
          {words.map((word) => {
            const isSaved = savedIds.includes(word.id);
            return (
              <li key={word.id} className="flex min-w-0 items-center gap-2 px-4 py-2.5">
                <Button
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  icon={<Icon icon={Volume2} size="sm" />}
                  label={t("sayWord", { word: word.word })}
                  onClick={() => speak(word.word, language)}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm break-words">
                    <span className="font-semibold">{word.word}</span>
                    <span className="text-fg-muted"> · {word.meaning}</span>
                  </span>
                  {isSentenceHidden ? null : (
                    <span className="mt-0.5 block text-xs break-words text-fg-muted">{word.sentence}</span>
                  )}
                </span>
                {onToggle ? (
                  <Button
                    size="sm"
                    variant={isSaved ? "secondary" : "ghost"}
                    icon={<Icon icon={isSaved ? BookmarkCheck : BookmarkPlus} size="sm" />}
                    label={t(isSaved ? "saved" : "save")}
                    onClick={() => onToggle(word.id)}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-4 text-sm text-fg-muted">{t("noWords")}</p>
      )}
    </section>
  );
}
