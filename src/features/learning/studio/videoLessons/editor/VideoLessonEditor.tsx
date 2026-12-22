"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import type { Locale } from "@/i18n/routing";
import { useRouter } from "@/i18n/navigation";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { VIDEO_LESSON_ACTIONS } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  findVideoLesson,
  studentsWorkingOn,
  videoLessonErrorKey,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoLesson } from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  PLAYER_ERROR_KINDS,
  useYouTubePlayer,
} from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatTime } from "@/shared/lib/format";
import { ArrowLeft, Send } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";
import { EDITOR_TABS, isEditorTab, type EditorTab } from "./lessonEditor.constants";
import { LessonSourceCard } from "./LessonSourceCard";
import { TranscriptTab } from "./TranscriptTab";
import { useLessonDraft } from "./useLessonDraft";
import { VocabularyTab } from "./VocabularyTab";
import { TrailName } from "@/shared/navigation/TrailName";

const PLAY_ONCE = 1;
const BANNER_STATUS = "info";
const PANEL_ID = "lesson-editor-panel";

/** Check what was picked for you, change a few things, then give it to a class. */
export function VideoLessonEditor({ lessonId }: { lessonId: string }) {
  const t = useTranslations("videoLessons.detail"),
    preview = useInstructorPreview();
  const lesson = findVideoLesson(preview.model, lessonId);
  if (!lesson || lesson.ownerId !== preview.userId)
    return (
      <EmptyState
        title={t("notFoundTitle")}
        description={t("notFoundNote")}
        actions={<Button variant="secondary" label={t("toList")} href={STUDIO_ROUTES.studioVideoLessons} />}
      />
    );
  return (
    <>
      <TrailName name={lesson.title || t("untitled")} />
      <Editor key={lesson.id} lesson={lesson} />
    </>
  );
}

function Editor({ lesson }: { lesson: VideoLesson }) {
  const t = useTranslations("videoLessons.editor"),
    tErrors = useTranslations("videoLessons.errors"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview(),
    router = useRouter(),
    showToast = useAppToast();
  const { content, change, cancel, isDirty } = useLessonDraft(lesson);
  const [tab, setTab] = useState<EditorTab>(EDITOR_TABS.TRANSCRIPT),
    [isDiscarding, setDiscarding] = useState(false),
    [error, setError] = useState<InstructorError | null>(null);
  const player = useYouTubePlayer(content.videoId, t("playerLabel"));
  const { isPlaying, positionMs } = player.state;
  const working = lesson.isDraft ? 0 : studentsWorkingOn(preview.model, lesson, preview.classNow);
  const savedAt = lesson.isDraft ? lesson.updatedAt : lesson.pending?.at;
  const isBlocked = player.state.error === PLAYER_ERROR_KINDS.NOT_EMBEDDABLE;
  const missing = !content.title.trim()
    ? t("missing.title")
    : !content.keyCueIndexes.length
      ? t("missing.keys")
      : null;
  const canSave = !missing && !isBlocked;
  const backHref = lesson.isDraft
    ? STUDIO_ROUTES.studioVideoLessons
    : STUDIO_ROUTES.studioVideoLesson(lesson.id);

  function save(next: string) {
    cancel();
    const result = preview.applyVideoLesson(
      { kind: VIDEO_LESSON_ACTIONS.SAVE, lessonId: lesson.id, content },
      preview.generation,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (next === STUDIO_ROUTES.studioVideoLesson(lesson.id)) showToast({ body: t("saved") });
    router.push(next);
  }

  function discard() {
    cancel();
    preview.applyVideoLesson({ kind: VIDEO_LESSON_ACTIONS.DISCARD, lessonId: lesson.id }, preview.generation);
    showToast({ body: t(lesson.isDraft ? "draftDeleted" : "changesDropped") });
    router.push(backHref);
  }

  const playCue = (index: number) => {
    const cue = content.cues[index];
    if (cue) player.controls.playRange({ startMs: cue.startMs, endMs: cue.endMs, plays: PLAY_ONCE });
  };
  const nowPlaying = isPlaying
    ? content.cues.findIndex((cue) => positionMs >= cue.startMs && positionMs < cue.endMs)
    : -1;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex min-w-0 flex-col items-start gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          icon={<Icon icon={ArrowLeft} size="sm" />}
          label={t(lesson.isDraft ? "toList" : "toLesson")}
          href={backHref}
        />
        <h1 className="text-2xl font-semibold">{t(lesson.isDraft ? "titleNew" : "titleEdit")}</h1>
        <p className="text-sm text-fg-muted">{t(lesson.isDraft ? "noteNew" : "noteEdit")}</p>
      </header>
      {working ? (
        <Banner
          status={BANNER_STATUS}
          title={t("workingTitle", { count: working })}
          description={t("workingNote")}
        />
      ) : null}

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        <LessonSourceCard content={content} onChange={change} player={player} />
        <section className={PANEL_CLASS}>
          <div className="px-4 pt-2">
            <TabList
              role="tablist"
              hasDivider
              value={tab}
              onChange={(value) => {
                if (isEditorTab(value)) setTab(value);
              }}
            >
              <Tab
                value={EDITOR_TABS.TRANSCRIPT}
                label={t("tabs.transcript", { count: content.cues.length })}
                panelId={PANEL_ID}
              />
              <Tab
                value={EDITOR_TABS.WORDS}
                label={t("tabs.words", { count: content.vocabulary.length })}
                panelId={PANEL_ID}
              />
            </TabList>
          </div>
          <div id={PANEL_ID} role="tabpanel">
            {tab === EDITOR_TABS.TRANSCRIPT ? (
              <TranscriptTab content={content} onChange={change} nowPlaying={nowPlaying} onPlay={playCue} />
            ) : (
              <VocabularyTab content={content} onChange={change} onPlay={playCue} />
            )}
          </div>
        </section>
      </div>

      <footer className="sticky bottom-0 z-sticky flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span aria-live="polite" className="text-fg-muted">
            {isDirty
              ? t("saving")
              : savedAt
                ? t("savedAt", { time: formatTime(savedAt, locale) })
                : t("noChanges")}
          </span>
          {savedAt ? (
            <Button
              size="sm"
              variant="ghost"
              label={t(lesson.isDraft ? "deleteDraft" : "dropChanges")}
              onClick={() => setDiscarding(true)}
            />
          ) : null}
          {error || missing || isBlocked ? (
            <span role={error ? "alert" : undefined} className="text-danger">
              {error ? tErrors(videoLessonErrorKey(error)) : (missing ?? t("blocked"))}
            </span>
          ) : null}
        </div>
        <span className="flex shrink-0 gap-2 *:grow sm:*:grow-0">
          <Button
            variant="secondary"
            label={t("save")}
            isDisabled={!canSave}
            onClick={() => save(STUDIO_ROUTES.studioVideoLesson(lesson.id))}
          />
          <Button
            variant="primary"
            icon={<Icon icon={Send} size="sm" />}
            label={t("saveAndAssign")}
            isDisabled={!canSave}
            onClick={() => save(STUDIO_ROUTES.studioAssignVideoLesson(lesson.id))}
          />
        </span>
      </footer>
      <AlertDialog
        isOpen={isDiscarding}
        onOpenChange={setDiscarding}
        title={t(lesson.isDraft ? "deleteDraft" : "dropChanges")}
        description={t(lesson.isDraft ? "deleteDraftNote" : "dropChangesNote")}
        actionLabel={t(lesson.isDraft ? "deleteDraft" : "dropChanges")}
        cancelLabel={t("cancel")}
        onAction={discard}
      />
    </div>
  );
}
