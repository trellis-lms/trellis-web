"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Spinner } from "@astryxdesign/core/Spinner";
import type { VideoFacts } from "@/entities/instructor/videoLessons/videoLessons.lookup";
import { VideoThumbnail } from "@/features/learning/learner/video/components/VideoThumbnail";
import { CircleCheck, Clapperboard } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { PANEL_CLASS } from "../detail/videoLessonDetail.constants";
import {
  IMPORT_SOURCES,
  IMPORT_STEP_ORDER,
  type ImportSource,
  type ImportStep,
} from "../import/videoImport.store";

type Props = {
  source: ImportSource;
  step: ImportStep;
  /** What is known of the video so far. */
  facts: VideoFacts | undefined;
  /** Whether the teacher may leave, in words. */
  note: string;
  onCancel: () => void;
};

/** What is being done with the video right now. */
export function ImportProgress({ source, step, facts, note, onCancel }: Props) {
  const t = useTranslations("videoLessons.create");
  const isLink = source.kind === IMPORT_SOURCES.LINK;
  const at = IMPORT_STEP_ORDER.indexOf(step);
  return (
    <section
      className={`${PANEL_CLASS} flex flex-col gap-5 p-4 sm:p-5`}
      aria-labelledby="import-progress"
      aria-busy
    >
      <h2 id="import-progress" className="font-semibold">
        {t("progressTitle")}
      </h2>
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
        {isLink ? (
          <VideoThumbnail
            videoId={source.videoId}
            durationSeconds={facts?.durationSeconds}
            className="shrink-0 sm:w-56"
          />
        ) : (
          <span className="grid aspect-video shrink-0 place-items-center rounded-card bg-surface-sunken text-fg-muted sm:w-56">
            <Icon icon={Clapperboard} size="lg" />
          </span>
        )}
        <div className="min-w-0">
          <p className="font-semibold break-words">
            {isLink ? (facts?.title ?? t("progressUnknown")) : source.fileName}
          </p>
          <p className="mt-1 text-sm text-fg-muted">{isLink ? facts?.channel : t("uploaded")}</p>
        </div>
      </div>
      <ol className="flex flex-col gap-3" aria-live="polite">
        {IMPORT_STEP_ORDER.map((item, order) => (
          <li
            key={item}
            className={cn("flex items-center gap-3 text-sm", order > at && "text-fg-muted")}
            aria-current={order === at ? "step" : undefined}
          >
            <span className="grid size-5 shrink-0 place-items-center">
              {order < at ? (
                <Icon icon={CircleCheck} size="sm" color="success" />
              ) : order === at ? (
                <Spinner size="sm" />
              ) : (
                <span aria-hidden className="size-2 rounded-full bg-border-strong" />
              )}
            </span>
            <span className={order === at ? "font-medium" : undefined}>
              {t(`steps.${source.kind}.${item}`)}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-fg-muted">{note}</p>
        <Button size="sm" variant="secondary" label={t("cancel")} onClick={onCancel} />
      </div>
    </section>
  );
}
