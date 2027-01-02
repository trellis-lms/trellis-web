"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import type { MeaningLookup } from "@/entities/instructor/videoLessons/videoLessons.drafts";
import type { VideoLesson, VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import {
  PLAYER_ERROR_KINDS,
  useYouTubePlayer,
} from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useLatest } from "@/shared/hooks/useLatest";
import { ArrowLeft, Send } from "@/ui/icons/lucide";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";
import { EDITOR_TABS, isEditorTab, type EditorTab } from "./lessonEditor.constants";
import { LessonSourceCard } from "./LessonSourceCard";
import { TranscriptTab } from "./TranscriptTab";
import { VocabularyTab, type SuggestionNotice } from "./VocabularyTab";

const PLAY_ONCE = 1;
const BANNER_STATUS = "info";
const PANEL_ID = "lesson-editor-panel";

/** Where the teacher goes once the lesson is saved. */
export const AFTER_SAVE = { LESSON: "lesson", ASSIGN: "assign" } as const;
export type AfterSave = (typeof AFTER_SAVE)[keyof typeof AFTER_SAVE];

type Props = {
  lesson: Pick<VideoLesson, "id" | "isDraft">;
  content: VideoLessonDraft;
  onChange: (content: VideoLessonDraft) => void;
  /** Meanings of the video's words, for the vocabulary tab to suggest from. */
  meaningOf?: MeaningLookup | undefined;
  suggestionNotice?: SuggestionNotice | undefined;
  /** Something about the sentences the teacher should know, above them. */
  notice?: ReactNode;
  /** Where the draft stands, in words. */
  draftStatus: string;
  /** There are edits not saved as a lesson yet, so they can be dropped. */
  canDiscard: boolean;
  /** Students still working on the version they were given. */
  working: number;
  error: ReactNode;
  isBusy?: boolean;
  onSave: (next: AfterSave) => void;
  onDiscard: () => void;
  /** The player learned whether the video may be shown here. */
  onEmbedChecked?: (isRefused: boolean) => void;
};

/** The review screen of a lesson, wherever the lesson is kept. */
export function LessonEditorView({
  lesson,
  content,
  onChange: change,
  meaningOf,
  suggestionNotice,
  notice,
  draftStatus,
  canDiscard,
  working,
  error,
  isBusy = false,
  onSave,
  onDiscard,
  onEmbedChecked,
}: Props) {
  const t = useTranslations("videoLessons.editor");
  const [tab, setTab] = useState<EditorTab>(EDITOR_TABS.TRANSCRIPT),
    [isDiscarding, setDiscarding] = useState(false);
  const player = useYouTubePlayer(content.videoId, t("playerLabel"), { eager: true });
  const { isPlaying, positionMs } = player.state;
  const isBlocked = player.state.error === PLAYER_ERROR_KINDS.NOT_EMBEDDABLE;
  const { isReady } = player.state;
  const onEmbedCheckedRef = useLatest(onEmbedChecked);
  // The player is an external system: only it knows whether the owner lets the video play here.
  useEffect(() => {
    if (isBlocked || isReady) onEmbedCheckedRef.current?.(isBlocked);
  }, [isBlocked, isReady, onEmbedCheckedRef]);
  const missing = !content.title.trim()
    ? t("missing.title")
    : !content.keyCueIndexes.length
      ? t("missing.keys")
      : null;
  const canSave = !missing && !isBlocked && !isBusy;
  const backHref = lesson.isDraft
    ? STUDIO_ROUTES.studioVideoLessons
    : STUDIO_ROUTES.studioVideoLesson(lesson.id);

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
          {notice}
          <div id={PANEL_ID} role="tabpanel">
            {tab === EDITOR_TABS.TRANSCRIPT ? (
              <TranscriptTab content={content} onChange={change} nowPlaying={nowPlaying} onPlay={playCue} />
            ) : (
              <VocabularyTab
                content={content}
                meaningOf={meaningOf}
                suggestionNotice={suggestionNotice}
                onChange={change}
                onPlay={playCue}
              />
            )}
          </div>
        </section>
      </div>

      <footer className="sticky bottom-0 z-sticky flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span aria-live="polite" className="text-fg-muted">
            {draftStatus}
          </span>
          {canDiscard ? (
            <Button
              size="sm"
              variant="ghost"
              label={t(lesson.isDraft ? "deleteDraft" : "dropChanges")}
              onClick={() => setDiscarding(true)}
            />
          ) : null}
          {error || missing || isBlocked ? (
            <span role={error ? "alert" : undefined} className="text-danger">
              {error || (missing ?? t("blocked"))}
            </span>
          ) : null}
        </div>
        <span className="flex shrink-0 gap-2 *:grow sm:*:grow-0">
          <Button
            variant="secondary"
            label={t("save")}
            isDisabled={!canSave}
            onClick={() => onSave(AFTER_SAVE.LESSON)}
          />
          <Button
            variant="primary"
            icon={<Icon icon={Send} size="sm" />}
            label={t("saveAndAssign")}
            isDisabled={!canSave}
            isLoading={isBusy}
            onClick={() => onSave(AFTER_SAVE.ASSIGN)}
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
        onAction={() => {
          setDiscarding(false);
          onDiscard();
        }}
      />
    </div>
  );
}
