"use client";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { READING_STYLES } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { Locale } from "@/i18n/routing";
import {
  CHINESE_SCRIPTS,
  defaultReading,
  isChineseLesson,
  withReading,
  withScript,
} from "@/entities/instructor/videoLessons/videoLessons.chinese";
import {
  VIDEO_LESSON_LIMITS as LIMITS,
  VIDEO_STEP_ORDER,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { estimatedMinutes } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { PlayerFrame } from "@/features/learning/learner/video/components/PlayerFrame";
import {
  PLAYER_ERROR_KINDS,
  type useYouTubePlayer,
} from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { formatClock, formatLanguage } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";

type Props = {
  content: VideoLessonDraft;
  onChange: (content: VideoLessonDraft) => void;
  player: ReturnType<typeof useYouTubePlayer>;
};

/** The video and what the lesson is, in sight while the teacher goes through the sentences. */
export function LessonSourceCard({ content, onChange, player }: Props) {
  const t = useTranslations("videoLessons.editor"),
    locale = useLocale() as Locale;
  const { error } = player.state;
  const facts = [
    ["channel", content.channel || (content.uploadName ? t("uploaded") : "")],
    ["length", formatClock(content.durationSeconds)],
    ["language", formatLanguage(content.language, locale)],
    ["keys", t("keysOf", { count: content.keyCueIndexes.length, max: LIMITS.KEY_SENTENCES })],
    ["words", String(content.vocabulary.length)],
    ["time", t("minutes", { count: estimatedMinutes(content.keyCueIndexes.length, VIDEO_STEP_ORDER) })],
  ] as const;
  const reading = content.reading ?? defaultReading(content.language);
  return (
    <section className={`${PANEL_CLASS} overflow-hidden lg:sticky lg:top-4`} aria-label={t("sourceLabel")}>
      {error ? (
        <div className="grid aspect-video place-content-center gap-3 bg-surface-sunken p-6 text-center">
          <p className="text-sm font-medium">
            {t(error === PLAYER_ERROR_KINDS.NOT_EMBEDDABLE ? "blocked" : "videoLost")}
          </p>
          <span>
            <Button
              size="sm"
              variant="secondary"
              label={t("otherVideo")}
              href={STUDIO_ROUTES.studioNewVideoLesson}
            />
          </span>
        </div>
      ) : (
        <PlayerFrame
          containerRef={player.containerRef}
          isReady={player.state.isReady}
          poster={player.poster}
        />
      )}
      <div className="flex min-w-0 flex-col gap-4 p-4">
        <TextInput
          label={t("lessonTitle")}
          width="100%"
          value={content.title}
          onChange={(title) => onChange({ ...content, title: title.slice(0, LIMITS.TITLE) })}
        />
        <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
          {facts.map(([key, value]) =>
            value ? (
              <div key={key} className="min-w-0">
                <dt className="text-xs text-fg-muted">{t(`facts.${key}`)}</dt>
                <dd className="mt-0.5 text-sm font-medium break-words">{value}</dd>
              </div>
            ) : null,
          )}
        </dl>
        {isChineseLesson(content.language) ? (
          <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-4">
            {/* Only the samples can be turned into the other script. */}
            {content.isStored ? null : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-fg-muted">
                  {t("script.label")}
                  {content.convertedFrom
                    ? ` · ${t("script.converted", { from: t(`script.${content.convertedFrom === CHINESE_SCRIPTS[0] ? "simplified" : "traditional"}`) })}`
                    : ""}
                </span>
                <SegmentedControl
                  size="sm"
                  label={t("script.label")}
                  value={content.language}
                  onChange={(value) => onChange(withScript(content, value))}
                >
                  {CHINESE_SCRIPTS.map((script, index) => (
                    <SegmentedControlItem
                      key={script}
                      value={script}
                      label={t(index === 0 ? "script.simplified" : "script.traditional")}
                    />
                  ))}
                </SegmentedControl>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-fg-muted">{t("reading.label")}</span>
              <SegmentedControl
                size="sm"
                label={t("reading.label")}
                value={reading}
                onChange={(value) => {
                  const next = Object.values(READING_STYLES).find((style) => style === value);
                  if (next) onChange(withReading(content, next));
                }}
              >
                {Object.values(READING_STYLES).map((style) => (
                  <SegmentedControlItem key={style} value={style} label={t(`reading.${style}`)} />
                ))}
              </SegmentedControl>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
