"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

export const VIDEO_AREA_VIEWS = { MINE: "mine", PUBLIC: "public" } as const;
const VIEWS = [
  { key: VIDEO_AREA_VIEWS.MINE, href: VIDEO_STUDY_ROUTES.library },
  { key: VIDEO_AREA_VIEWS.PUBLIC, href: VIDEO_STUDY_ROUTES.publicList },
] as const;

/** The two halves of the video area: the learner's own library and the public list. */
export function VideoAreaSwitch({ current }: { current: (typeof VIEWS)[number]["key"] }) {
  const t = useTranslations("publicVideos.switch");
  return (
    <nav aria-label={t("label")} className="flex flex-wrap gap-2">
      {VIEWS.map((view) => (
        <Button
          key={view.key}
          size="sm"
          variant={view.key === current ? "primary" : "secondary"}
          aria-current={view.key === current ? "page" : undefined}
          label={t(view.key)}
          href={view.href}
        />
      ))}
    </nav>
  );
}
