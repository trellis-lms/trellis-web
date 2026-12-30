"use client";

import { useTranslations } from "next-intl";
import type { MessageKey } from "@/i18n/i18n.types";
import { INTRO_VIDEOS, INTRO_VIDEO_SIZE, type IntroFilm } from "@/shared/constants/introVideo.constants";
import { cn } from "@/ui/lib/cn";

/**
 * A film with what happens in it written out in the reader's language: the captions in the picture are
 * English and the sound is music only. Nothing loads or plays until the viewer presses play.
 */
export function IntroVideo({ film, className }: { film: IntroFilm; className?: string }) {
  const t = useTranslations("onboarding.video");
  const tRoot = useTranslations();
  const files = INTRO_VIDEOS[film];
  const prefix = `onboarding.video.${film}.captions`;
  const captions = Object.keys(tRoot.raw(prefix as MessageKey));
  const tStep = (key: string) =>
    tRoot.rich(`${prefix}.${key}` as MessageKey, { em: (chunks) => <strong>{chunks}</strong> });
  return (
    <div className={cn("mx-auto w-full min-w-0", className)}>
      <div className="aspect-video overflow-hidden rounded-card border border-border bg-surface">
        <video
          controls
          playsInline
          preload="none"
          poster={files.poster}
          width={INTRO_VIDEO_SIZE.width}
          height={INTRO_VIDEO_SIZE.height}
          aria-label={t(`${film}.name`)}
          className="size-full"
        >
          <source src={files.webm} type="video/webm" />
          <source src={files.mp4} type="video/mp4" />
          {t("noScript")}
        </video>
      </div>
      <details className="mt-2 text-sm text-fg-muted">
        <summary className="cursor-pointer py-1 font-medium text-fg">{t("steps")}</summary>
        <ol className="mt-1 list-decimal space-y-1 pl-5">
          {captions.map((key) => (
            <li key={key}>{tStep(key)}</li>
          ))}
        </ol>
      </details>
    </div>
  );
}
