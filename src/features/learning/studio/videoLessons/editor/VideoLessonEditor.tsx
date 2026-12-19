"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { FileInput } from "@astryxdesign/core/FileInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { EXAMPLE_VIDEO_IDS, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { parseYoutubeVideoId } from "@/entities/learning/videoStudy/videoStudy.selectors";
import { parseCaptionFile } from "@/entities/learning/videoStudy/videoStudy.vtt";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  draftFromCaptions,
  draftFromTranscript,
} from "@/entities/instructor/videoLessons/videoLessons.drafts";
import { videoLessonErrorKey } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { LessonContentForm } from "./LessonContentForm";

const FIELD_ERROR = "error" as const;
const CAPTION_ACCEPT = ".vtt,.srt";
/** Spoken languages a teacher can pick for an uploaded caption file. */
const UPLOAD_LANGUAGES = [
  CONTENT_LANGUAGES.EN,
  CONTENT_LANGUAGES.ZH,
  CONTENT_LANGUAGES.JA,
  CONTENT_LANGUAGES.VI,
];
const SOURCE_ISSUES = {
  INVALID: "invalidUrl",
  NO_TRANSCRIPT: "noTranscript",
  UNREADABLE: "uploadFailed",
} as const;
type SourceIssue = (typeof SOURCE_ISSUES)[keyof typeof SOURCE_ISSUES];

/**
 * Two steps: a YouTube link becomes a transcript, then the teacher picks the key sentences and the
 * words. The mock knows the transcript of its sample videos; any other video needs a caption file.
 */
export function VideoLessonEditor() {
  const t = useTranslations("videoLessons.editor"),
    tLanguages = useTranslations("videoStudy.languages"),
    tErrors = useTranslations("videoLessons.errors");
  const preview = useInstructorPreview(),
    router = useRouter();
  const [url, setUrl] = useState(""),
    [issue, setIssue] = useState<SourceIssue | null>(null),
    [pendingId, setPendingId] = useState<string | null>(null),
    [language, setLanguage] = useState<string>(CONTENT_LANGUAGES.EN),
    [file, setFile] = useState<File | null>(null),
    [draft, setDraft] = useState<VideoLessonDraft | null>(null),
    [generation] = useState(preview.generation),
    [error, setError] = useState<InstructorError | null>(null);

  function fetchTranscript(input: string) {
    const videoId = parseYoutubeVideoId(input.trim());
    setFile(null);
    if (!videoId) {
      setIssue(SOURCE_ISSUES.INVALID);
      setPendingId(null);
      return;
    }
    const view = findVideoFixture(videoId);
    if (view) {
      setIssue(null);
      setDraft(draftFromTranscript(view));
      return;
    }
    setIssue(SOURCE_ISSUES.NO_TRANSCRIPT);
    setPendingId(videoId);
  }

  async function readCaptions(selected: File | File[] | null) {
    const one = Array.isArray(selected) ? (selected[0] ?? null) : selected;
    setFile(one);
    if (!one || !pendingId) return;
    const cues = parseCaptionFile(await one.text());
    if (!cues.length) {
      setIssue(SOURCE_ISSUES.UNREADABLE);
      return;
    }
    setIssue(null);
    setDraft(draftFromCaptions(pendingId, language, cues));
  }

  if (draft)
    return (
      <LessonContentForm
        draft={draft}
        onChange={setDraft}
        onChangeVideo={() => {
          setDraft(null);
          setError(null);
        }}
        error={error ? tErrors(videoLessonErrorKey(error)) : null}
        onSave={() => {
          const result = preview.applyVideoLesson(
            { kind: VIDEO_LESSON_ACTIONS.CREATE, ...draft },
            generation,
          );
          if (!result.ok) {
            setError(result.error);
            return;
          }
          const created = result.model.videoLessons[0];
          router.push(
            created ? STUDIO_ROUTES.studioVideoLesson(created.id) : STUDIO_ROUTES.studioVideoLessons,
          );
        }}
      />
    );

  return (
    <div className="flex max-w-2xl min-w-0 flex-col gap-6">
      <header className="min-w-0">
        <p className="text-xs font-semibold text-fg-muted">{t("stepSource")}</p>
        <h1 className="mt-1 text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      <form
        className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5"
        onSubmit={(event) => {
          event.preventDefault();
          fetchTranscript(url);
        }}
      >
        <TextInput
          label={t("url")}
          description={t("urlHint")}
          value={url}
          onChange={(value) => {
            setUrl(value);
            setIssue(null);
          }}
          status={issue === SOURCE_ISSUES.INVALID ? { type: FIELD_ERROR, message: t(issue) } : undefined}
        />
        <span>
          <Button type="submit" variant="primary" label={t("fetch")} />
        </span>
        <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
          {t("samples")}
          {EXAMPLE_VIDEO_IDS.map((videoId) => (
            <Button
              key={videoId}
              size="sm"
              variant="secondary"
              label={findVideoFixture(videoId)?.source.title ?? videoId}
              onClick={() => {
                const link = `https://www.youtube.com/watch?v=${videoId}`;
                setUrl(link);
                fetchTranscript(link);
              }}
            />
          ))}
        </p>
      </form>

      {pendingId && issue !== SOURCE_ISSUES.INVALID ? (
        <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5">
          <p className="text-sm">{t("noTranscript")}</p>
          <Selector
            label={t("language")}
            value={language}
            onChange={setLanguage}
            options={UPLOAD_LANGUAGES.map((value) => ({ value, label: tLanguages(value) }))}
          />
          <FileInput
            label={t("upload")}
            description={t("uploadHint")}
            accept={CAPTION_ACCEPT}
            value={file}
            onChange={(selected) => void readCaptions(selected)}
            status={issue === SOURCE_ISSUES.UNREADABLE ? { type: FIELD_ERROR, message: t(issue) } : undefined}
          />
        </section>
      ) : null}
    </div>
  );
}
