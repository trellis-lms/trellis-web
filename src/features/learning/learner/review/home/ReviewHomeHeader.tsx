"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CircleHelp, Library, Settings } from "@/ui/icons/lucide";
import { GUIDE_TARGETS } from "./reviewHome.constants";

type Props = {
  /** Null hides the buttons, while there is nothing to open them on. */
  onGuide: (() => void) | null;
  onSettings: () => void;
};

/** The review home's title with its guide, settings and word-list buttons. */
export function ReviewHomeHeader({ onGuide, onSettings }: Props) {
  const t = useTranslations("learnerReview");
  return (
    <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
      <div className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </div>
      {onGuide ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="ghost"
            label={t("guide.open")}
            icon={<Icon icon={CircleHelp} size="sm" />}
            onClick={onGuide}
          />
          <Button
            variant="ghost"
            label={t("settings.open")}
            icon={<Icon icon={Settings} size="sm" />}
            onClick={onSettings}
          />
          <span id={GUIDE_TARGETS.WORDS}>
            <Button
              variant="secondary"
              label={t("wordsLink")}
              icon={<Icon icon={Library} size="sm" />}
              href={LEARNING_ROUTES.reviewWords}
            />
          </span>
        </div>
      ) : null}
    </header>
  );
}
