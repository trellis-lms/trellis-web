"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { SELF_RATINGS, type SelfRating } from "@/entities/learning/videoStudy/videoStudy.constants";

type Props = { value: SelfRating | null; isDisabled?: boolean; onRate: (rating: SelfRating) => void };

export function SelfRatingButtons({ value, isDisabled = false, onRate }: Props) {
  const t = useTranslations("videoStudy.shadowing");
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={t("rateLabel")}>
      <p className="text-sm font-medium text-fg">{t("rateTitle")}</p>
      <div className="grid grid-cols-3 gap-2">
        {Object.values(SELF_RATINGS).map((rating) => (
          <Button
            key={rating}
            size="sm"
            width="100%"
            variant={value === rating ? "primary" : "secondary"}
            isDisabled={isDisabled}
            label={t(`ratings.${rating}`)}
            onClick={() => onRate(rating)}
          />
        ))}
      </div>
    </div>
  );
}
