"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { PublicVideoSection } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { PublicVideoCard } from "@/features/learning/shared/publicVideos/PublicVideoCard";
import { TOPIC_ICONS } from "@/features/learning/shared/publicVideos/publicVideoTopics.constants";
import { PUBLIC_VIDEO_QUERY } from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import { usePublicVideoLabels } from "@/features/learning/shared/publicVideos/usePublicVideoLabels";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { cn } from "@/ui/lib/cn";

const CARD_CLASSES = "w-64 shrink-0 snap-start sm:w-auto";
/** From `sm` up a row is one line, so a card past the last column is left out: by position. */
const PAST_COLUMNS = ["", "", "sm:hidden lg:block", "sm:hidden xl:block"] as const;

/** One row per topic: a sideways scroller on a phone, a grid from `sm` up. */
export function TopicSections({ sections, sort }: { sections: PublicVideoSection[]; sort?: string }) {
  const t = useTranslations("publicVideos"),
    labels = usePublicVideoLabels();
  const hrefOf = (topic: PublicVideoSection["topic"]) => {
    const params = new URLSearchParams({ [PUBLIC_VIDEO_QUERY.TOPIC]: topic });
    if (sort) params.set(PUBLIC_VIDEO_QUERY.SORT, sort);
    return `${VIDEO_STUDY_ROUTES.publicList}?${params.toString()}`;
  };
  return (
    <div className="flex min-w-0 flex-col gap-8">
      {sections.map((section) => {
        const name = labels.topic(section.topic);
        const headingId = `topic-${section.topic.toLowerCase()}`;
        return (
          <section key={section.topic} aria-labelledby={headingId} className="flex min-w-0 flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-info-subtle text-fg-brand">
                  <Icon icon={TOPIC_ICONS[section.topic]} size="sm" />
                </span>
                <h2 id={headingId} className="text-lg font-semibold text-fg">
                  {name}
                </h2>
                <p className="shrink-0 text-sm text-fg-muted">{t("videoCount", { count: section.count })}</p>
              </div>
              <Link
                href={hrefOf(section.topic)}
                aria-label={t("seeAllOf", { topic: name })}
                className="shrink-0 text-sm font-medium text-fg-brand hover:underline"
              >
                {t("seeAll")}
              </Link>
            </div>
            <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto p-1 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible lg:grid-cols-3 xl:grid-cols-4">
              {section.items.map((video, index) => (
                <li key={video.videoId} className={cn(CARD_CLASSES, PAST_COLUMNS[index])}>
                  <PublicVideoCard video={video} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
