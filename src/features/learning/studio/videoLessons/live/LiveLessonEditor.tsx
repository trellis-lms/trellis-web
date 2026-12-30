"use client";
import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import { videoLessonsApi } from "@/entities/videoLessons/videoLessons.api";
import { toLessonBody, toLessonDraft } from "@/entities/videoLessons/videoLessons.mappers";
import {
  useAssignmentsOfLesson,
  useInvalidateVideoLessons,
  useVideoLessonToEdit,
} from "@/entities/videoLessons/videoLessons.queries";
import type { VideoLessonDto } from "@/entities/videoLessons/videoLessons.types";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { formatTime } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { AFTER_SAVE, LessonEditorView, type AfterSave } from "../editor/LessonEditorView";
import { AutoCaptionsNotice } from "./AutoCaptionsNotice";
import { LessonQueryState } from "./LessonQueryState";
import { MeaningsNotice } from "./MeaningsNotice";
import { OwnLanguageNotice } from "./OwnLanguageNotice";
import { useLessonEnrichment } from "./useLessonEnrichment";
import { useWordSuggestions } from "./useWordSuggestions";
import { useLessonErrorText } from "./useLessonErrorText";
import { DRAFT_PHASES, useLiveLessonDraft } from "./useLiveLessonDraft";

const CONFLICT_STATUS = "warning";

/** Check what was picked from the video, fix the captions, then save the lesson. */
export function LiveLessonEditor({ lessonId }: { lessonId: string }) {
  const lesson = useVideoLessonToEdit(lessonId);
  const content = lesson.data?.draft ?? lesson.data?.saved;
  if (!lesson.data || !content)
    return <LessonQueryState error={lesson.error} onRetry={() => void lesson.refetch()} />;
  return (
    <Editor
      // Reloading after a conflict starts again from the server's version.
      key={lesson.dataUpdatedAt}
      lesson={lesson.data}
      initial={toLessonDraft(content)}
      onReload={() => void lesson.refetch()}
    />
  );
}

type Props = { lesson: VideoLessonDto; initial: VideoLessonDraft; onReload: () => void };

function Editor({ lesson, initial, onReload }: Props) {
  const t = useTranslations("videoLessons.editor"),
    locale = useLocale() as Locale,
    errorText = useLessonErrorText(),
    router = useRouter(),
    showToast = useAppToast(),
    invalidate = useInvalidateVideoLessons();
  const isNew = !lesson.saved;
  const { content, change, phase, savedAt, finish } = useLiveLessonDraft(lesson, initial);
  const enrichment = useLessonEnrichment(initial, isNew, change);
  const suggestions = useWordSuggestions(content.transcriptId, content.language);
  const assignments = useAssignmentsOfLesson(lesson.id);
  const [error, setError] = useState<unknown>(null),
    [isBusy, setBusy] = useState(false),
    [openedAt] = useState(() => Date.now());
  const isRefused = useRef(lesson.embedRefused);

  async function save(next: AfterSave) {
    setBusy(true);
    setError(null);
    try {
      await finish((version) => videoLessonsApi.save(lesson.id, version, toLessonBody(content)));
      void invalidate();
      if (next === AFTER_SAVE.LESSON) showToast({ body: t("saved") });
      router.push(
        next === AFTER_SAVE.ASSIGN
          ? STUDIO_ROUTES.studioAssignVideoLesson(lesson.id)
          : STUDIO_ROUTES.studioVideoLesson(lesson.id),
      );
    } catch (cause) {
      setError(cause);
      setBusy(false);
    }
  }

  async function discard() {
    setBusy(true);
    try {
      await finish((version) => videoLessonsApi.dropDraft(lesson.id, version));
      void invalidate();
      showToast({ body: t(isNew ? "draftDeleted" : "changesDropped") });
      router.push(isNew ? STUDIO_ROUTES.studioVideoLessons : STUDIO_ROUTES.studioVideoLesson(lesson.id));
    } catch (cause) {
      setBusy(false);
      showToast({ body: errorText(cause), tone: TOAST_TONES.ERROR });
    }
  }

  function reportEmbedding(refused: boolean) {
    if (refused === isRefused.current) return;
    isRefused.current = refused;
    // Only advice for the list and the assign form: the next opening reports it again if this is lost.
    videoLessonsApi.reportEmbedding(lesson.id, refused).then(invalidate, () => {
      isRefused.current = !refused;
    });
  }

  const draftStatus = {
    [DRAFT_PHASES.SAVING]: t("saving"),
    [DRAFT_PHASES.FAILED]: t("saveFailed"),
    [DRAFT_PHASES.CONFLICT]: t("conflictTitle"),
    [DRAFT_PHASES.IDLE]: savedAt ? t("savedAt", { time: formatTime(savedAt, locale) }) : t("noChanges"),
  }[phase];
  const working = (assignments.data ?? [])
    .filter((item) => !item.cancelledAt && Date.parse(item.dueAt) > openedAt)
    .reduce((sum, item) => sum + item.students - item.completed, 0);

  return (
    <>
      <TrailName name={content.title} />
      <UnsavedGuard isDirty={!isBusy && phase === DRAFT_PHASES.FAILED} />
      {phase === DRAFT_PHASES.CONFLICT ? (
        <div role="alert" className="mb-4">
          <Banner
            status={CONFLICT_STATUS}
            title={t("conflictTitle")}
            description={t("conflictNote")}
            endContent={<Button size="sm" variant="secondary" label={t("reload")} onClick={onReload} />}
          />
        </div>
      ) : null}
      <LessonEditorView
        lesson={{ id: lesson.id, isDraft: isNew }}
        content={content}
        onChange={change}
        meaningOf={suggestions.meaningOf}
        suggestionNotice={suggestions.notice}
        notice={
          <>
            {isNew ? <OwnLanguageNotice language={content.language} /> : null}
            <AutoCaptionsNotice transcriptId={isNew ? initial.transcriptId : undefined} />
            <MeaningsNotice enrichment={enrichment} />
          </>
        }
        draftStatus={draftStatus}
        canDiscard={isNew || savedAt !== undefined}
        working={isNew ? 0 : working}
        error={error ? errorText(error) : null}
        isBusy={isBusy || phase === DRAFT_PHASES.CONFLICT}
        onSave={(next) => void save(next)}
        onDiscard={() => void discard()}
        onEmbedChecked={reportEmbedding}
      />
    </>
  );
}
