"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SEO_LIMITS } from "@/entities/seo/seo.constants";
import type { SeoSettingsView } from "@/entities/seo/seo.types";
import { LOCALES, type Locale } from "@/i18n/routing";
import { fieldError } from "@/shared/lib/formStatus";

type Locales = SeoSettingsView["locales"];
type BuiltInText = { title: string; description: string };

/** The other languages' messages are not in the page; they are fetched to show as placeholders. */
function useBuiltInText(): Partial<Record<Locale, BuiltInText>> {
  const [texts, setTexts] = useState<Partial<Record<Locale, BuiltInText>>>({});
  useEffect(() => {
    let isActive = true;
    void Promise.all(
      LOCALES.map(async (locale) => {
        const [home, common] = await Promise.all([
          import(`@/i18n/messages/${locale}/home.json`),
          import(`@/i18n/messages/${locale}/common.json`),
        ]);
        return [locale, { title: home.default.meta.title, description: common.default.metadata.description }];
      }),
    ).then((entries) => {
      if (isActive) setTexts(Object.fromEntries(entries));
    });
    return () => {
      isActive = false;
    };
  }, []);
  return texts;
}

export function SeoHomeText({
  locales,
  errorOf,
  onChange,
}: {
  locales: Locales;
  errorOf: (field: string) => string | undefined;
  onChange: (locales: Locales, field: string) => void;
}) {
  const t = useTranslations("adminAccess.seo");
  const builtIn = useBuiltInText();
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {LOCALES.map((locale) => {
        const text = locales[locale];
        const titleField = `locales.${locale}.title`;
        const descriptionField = `locales.${locale}.description`;
        // Code points, as the backend counts.
        const titleLength = [...text.title].length;
        const descriptionLength = [...text.description].length;
        return (
          <fieldset key={locale} className="flex min-w-0 flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">{t(`languages.${locale}`)}</legend>
            <TextInput
              label={t("homeTitle")}
              description={t("counter", { count: titleLength, limit: SEO_LIMITS.TITLE })}
              width="100%"
              placeholder={builtIn[locale]?.title}
              value={text.title}
              onChange={(title) => onChange({ ...locales, [locale]: { ...text, title } }, titleField)}
              status={fieldError(
                errorOf(titleField) ??
                  (titleLength > SEO_LIMITS.TITLE ? t("fieldErrors.tooLong") : undefined),
              )}
            />
            <TextArea
              rows={2}
              label={t("homeDescription")}
              description={t("counter", { count: descriptionLength, limit: SEO_LIMITS.DESCRIPTION })}
              width="100%"
              placeholder={builtIn[locale]?.description}
              value={text.description}
              onChange={(description) =>
                onChange({ ...locales, [locale]: { ...text, description } }, descriptionField)
              }
              status={fieldError(
                errorOf(descriptionField) ??
                  (descriptionLength > SEO_LIMITS.DESCRIPTION ? t("fieldErrors.tooLong") : undefined),
              )}
            />
          </fieldset>
        );
      })}
    </div>
  );
}
