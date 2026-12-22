"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { Locale } from "@/i18n/routing";
import { LESSON_LANGUAGES, LOOKUP_FAILURES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { parseYoutubeVideoId } from "@/entities/learning/videoStudy/videoStudy.selectors";
import { parseCaptionFile } from "@/entities/learning/videoStudy/videoStudy.vtt";
import { YOUTUBE_WATCH_URL } from "@/shared/constants/youtube.constants";
import { formatLanguage, formatList } from "@/shared/lib/format";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";
import { IMPORT_SOURCES, videoImport, type VideoImport } from "../import/videoImport.store";

const FIELD_ERROR = "error" as const;
const CAPTION_FILE = /\.(vtt|srt)$/i;
const ACCEPTED_FILES = ".mp4,.webm,.mov,.vtt,.srt";
/** Each value is also an i18n key segment. */
const FILE_ISSUES = { UNREADABLE: "unreadable", NEEDS_VIDEO: "needsVideo" } as const;
type FileIssue = (typeof FILE_ISSUES)[keyof typeof FILE_ISSUES];

type Props = {
  /** The attempt that did not work, so its link is still there to correct. */
  failed: VideoImport | null;
  onReady: (draft: VideoLessonDraft) => void;
};

export function AddVideoPanel({ failed, onReady }: Props) {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale;
  const source = failed?.source;
  const failedId = source?.kind === IMPORT_SOURCES.LINK ? source.videoId : undefined;
  const [url, setUrl] = useState(failedId ? `${YOUTUBE_WATCH_URL}${failedId}` : ""),
    [language, setLanguage] = useState<string>(source?.language ?? LESSON_LANGUAGES[0] ?? ""),
    [isWrongLink, setWrongLink] = useState(false),
    [fileIssue, setFileIssue] = useState<FileIssue | null>(null);
  // The message is about the link that failed; editing the link makes it stale.
  const failure = failedId && parseYoutubeVideoId(url) === failedId ? failed?.failure : undefined;

  function check(input: string, chosen = language) {
    const videoId = parseYoutubeVideoId(input);
    setWrongLink(!videoId);
    if (videoId) videoImport.start({ kind: IMPORT_SOURCES.LINK, videoId, language: chosen });
  }

  function typeUrl(value: string) {
    // More than one new character at once is a paste: nobody should have to press a button after it.
    const isPasted = value.length > url.length + 1;
    setUrl(value);
    setWrongLink(false);
    if (isPasted) check(value);
  }

  async function takeFiles(selected: File | File[] | null) {
    const files = Array.isArray(selected) ? selected : selected ? [selected] : [];
    if (!files.length) return;
    const captionFile = files.find((file) => CAPTION_FILE.test(file.name));
    const video = files.find((file) => file !== captionFile);
    const cues = captionFile ? parseCaptionFile(await captionFile.text()) : undefined;
    if (cues && !cues.length) {
      setFileIssue(FILE_ISSUES.UNREADABLE);
      return;
    }
    if (video) {
      videoImport.start({ kind: IMPORT_SOURCES.UPLOAD, fileName: video.name, language, cues });
      return;
    }
    const videoId = parseYoutubeVideoId(url);
    if (!cues || !videoId) {
      setFileIssue(FILE_ISSUES.NEEDS_VIDEO);
      return;
    }
    // Loaded on use: the module carries the sample transcripts.
    const { lessonFromCaptions } = await import("@/entities/instructor/videoLessons/videoLessons.lookup");
    onReady(lessonFromCaptions(videoId, language, cues, locale));
  }

  return (
    <section className={`${PANEL_CLASS} flex flex-col gap-4 p-4 sm:p-5`} aria-labelledby="add-video">
      <h2 id="add-video" className="font-semibold">
        {t("linkTitle")}
      </h2>
      <form
        className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          check(url);
        }}
      >
        <div className="min-w-0 sm:col-span-2">
          <TextInput
            label={t("url")}
            description={t("urlHint")}
            width="100%"
            value={url}
            hasAutoFocus
            onChange={typeUrl}
            status={isWrongLink ? { type: FIELD_ERROR, message: t("wrongLink") } : undefined}
          />
        </div>
        <Selector
          label={t("language")}
          value={language}
          onChange={setLanguage}
          options={LESSON_LANGUAGES.map((value) => ({ value, label: formatLanguage(value, locale) }))}
        />
        <Button type="submit" variant="primary" label={t("continue")} isDisabled={!url.trim()} />
      </form>

      {failure ? (
        <div role="alert">
          <Banner
            status={FIELD_ERROR}
            title={
              failure.reason === LOOKUP_FAILURES.LANGUAGE_MISSING
                ? t("captionLanguages", {
                    languages: formatList(
                      failure.languages.map((value) => formatLanguage(value, locale)),
                      locale,
                    ),
                  })
                : t(`failures.${failure.reason}`)
            }
            description={t(`nextSteps.${failure.reason}`)}
            endContent={
              failure.languages.length ? (
                <span className="flex flex-wrap gap-2">
                  {failure.languages.map((value) => (
                    <Button
                      key={value}
                      size="sm"
                      variant="secondary"
                      label={t("useLanguage", { language: formatLanguage(value, locale) })}
                      onClick={() => check(url, value)}
                    />
                  ))}
                </span>
              ) : undefined
            }
          />
        </div>
      ) : null}

      <div className="flex items-center gap-3 text-sm text-fg-muted">
        <span aria-hidden className="h-px flex-1 bg-border" />
        {t("or")}
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>
      <FileInput
        label={t("files")}
        description={t("filesHint")}
        placeholder={t("filesPlaceholder")}
        mode="dropzone"
        width="100%"
        accept={ACCEPTED_FILES}
        isMultiple
        maxFiles={2}
        value={[]}
        onChange={(files) => void takeFiles(files)}
        status={fileIssue ? { type: FIELD_ERROR, message: t(`fileIssues.${fileIssue}`) } : undefined}
      />
    </section>
  );
}
