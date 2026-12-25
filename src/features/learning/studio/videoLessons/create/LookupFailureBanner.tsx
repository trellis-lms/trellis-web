"use client";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import type { Locale } from "@/i18n/routing";
import { LOOKUP_FAILURES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { formatLanguage, formatList } from "@/shared/lib/format";
import type { VideoImport } from "../import/videoImport.store";

const FAILURE_STATUS = "error" as const;

export function LookupFailureBanner({
  failure,
  onUseLanguage,
}: {
  failure: NonNullable<VideoImport["failure"]>;
  onUseLanguage: (language: string) => void;
}) {
  const t = useTranslations("videoLessons.create"),
    locale = useLocale() as Locale;
  return (
    <div role="alert">
      <Banner
        status={FAILURE_STATUS}
        title={
          failure.reason === LOOKUP_FAILURES.LANGUAGE_MISSING && failure.languages.length
            ? t("captionLanguages", {
                languages: formatList(
                  failure.languages.map((value) => formatLanguage(value, locale)),
                  locale,
                ),
              })
            : t(`failures.${failure.reason}`)
        }
        description={t(`nextSteps.${failure.reason}`)}
        endContent={
          failure.languages.length ? (
            <span className="flex flex-wrap gap-2">
              {failure.languages.map((value) => (
                <Button
                  key={value}
                  size="sm"
                  variant="secondary"
                  label={t("useLanguage", { language: formatLanguage(value, locale) })}
                  onClick={() => onUseLanguage(value)}
                />
              ))}
            </span>
          ) : undefined
        }
      />
    </div>
  );
}
