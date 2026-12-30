"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SHOWCASE_VIDEO } from "@/features/video-study/shared/studyDemo.constants";
import { Link } from "@/i18n/navigation";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import type { STAGE_WORDS } from "../shared/stageWords.constants";

type PhoneWordCardProps = {
  wordKey: (typeof STAGE_WORDS)[number]["key"];
  /** The word as a dictionary would list it. */
  headword: string;
  isSaved: boolean;
  onSave: () => void;
};

/** What a tapped word of the stage's line means, and the way to keep it. */
export function PhoneWordCard({ wordKey, headword, isSaved, onSave }: PhoneWordCardProps) {
  const t = useTranslations("home.phone");
  return (
    <div className="mx-4 mt-3 flex animate-settle items-center justify-between gap-3 rounded-card bg-surface p-3 pl-4 text-fg">
      <div className="min-w-0">
        <p lang="en" className="text-lg font-bold">
          {headword}
        </p>
        <p className="text-sm text-fg-muted">{t(`words.${wordKey}`)}</p>
        {isSaved ? (
          <Link
            href={VIDEO_STUDY_ROUTES.study(SHOWCASE_VIDEO.videoId)}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-fg-brand underline underline-offset-4"
          >
            {t("preview")}
          </Link>
        ) : null}
      </div>
      <Button
        variant={isSaved ? "secondary" : "primary"}
        size="lg"
        className="min-h-11 shrink-0"
        label={isSaved ? t("savedWord") : t("saveWord")}
        isDisabled={isSaved}
        onClick={onSave}
      />
    </div>
  );
}
