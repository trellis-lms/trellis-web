"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { StudyScreenDemo } from "@/features/video-study/shared/StudyScreenDemo";
import { ShowcaseSceneProvider } from "@/features/video-study/shared/studyDemo.scene";
import { Check, Sparkles } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const HIGHLIGHTS = ["transcript", "shadowing", "dictation"] as const;
const SECTION = {
  base: "rounded-dialog bg-surface-warm px-4 py-5",
  full: "grid gap-10 md:px-12 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14",
  compact: "md:px-8 md:py-6",
} as const;
const TITLE = { full: "md:text-5xl", compact: "md:text-3xl" } as const;

/**
 * The top of the video page. Somebody new is shown what studying a video looks like; somebody with
 * videos of their own (`isCompact`) gets the title and what is passed in, and nothing to scroll past.
 */
export function VideoHero({ isCompact, children }: { isCompact: boolean; children: ReactNode }) {
  const t = useTranslations("videoStudy.library");
  return (
    <section
      aria-labelledby="video-library-heading"
      className={cn(SECTION.base, isCompact ? SECTION.compact : SECTION.full)}
    >
      <div className={cn("flex min-w-0 flex-col gap-4", !isCompact && "md:gap-6")}>
        {isCompact ? null : (
          <p className="hidden w-fit items-center gap-2 rounded-control bg-surface px-3 py-1.5 text-xs font-semibold text-fg-brand md:inline-flex">
            <Icon icon={Sparkles} size="xsm" />
            {t("eyebrow")}
          </p>
        )}
        <h1
          id="video-library-heading"
          className={cn("text-2xl font-bold text-balance text-fg", isCompact ? TITLE.compact : TITLE.full)}
        >
          {t("title")}
        </h1>
        {isCompact ? null : (
          <p className="max-w-xl text-base text-fg-muted max-md:order-1 md:text-lg">{t("description")}</p>
        )}
        {children}
        {isCompact ? null : (
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-fg max-md:order-2">
            {HIGHLIGHTS.map((key) => (
              <li key={key} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-success-subtle text-success">
                  <Icon icon={Check} size="xsm" />
                </span>
                {t(`highlights.${key}`)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {isCompact ? null : (
        <ShowcaseSceneProvider>
          <StudyScreenDemo />
        </ShowcaseSceneProvider>
      )}
    </section>
  );
}
