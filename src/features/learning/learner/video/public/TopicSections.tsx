"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import type { PublicVideoSection } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import { PublicVideoRow } from "@/features/learning/shared/publicVideos/PublicVideoRow";
import { TOPIC_ICONS } from "@/features/learning/shared/publicVideos/publicVideoTopics.constants";
import { PUBLIC_VIDEO_QUERY } from "@/features/learning/shared/publicVideos/usePublicVideoFilters";
import { usePublicVideoLabels } from "@/features/learning/shared/publicVideos/usePublicVideoLabels";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

/** One row per topic, and one for the videos with none, in the order they are sent. */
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
            <PublicVideoRow videos={section.items} />
          </section>
        );
      })}
    </div>
  );
}
