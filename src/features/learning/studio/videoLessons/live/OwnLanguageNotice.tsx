"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

/**
 * Query of the editor's address: the language the teacher asked for, when the video has no captions
 * in it. In the address because the editor opens as a new document.
 */
export const ASKED_LANGUAGE_QUERY = "asked";

/** Says that the new lesson was made from the video's own captions. */
export function OwnLanguageNotice({ language }: { language: string }) {
  const t = useTranslations("videoLessons.editor");
  const locale = useLocale();
  const asked = useSearchParams().get(ASKED_LANGUAGE_QUERY);
  // The address is anybody's to edit: only something shaped like a language is named.
  if (!asked || !/^[a-z]{2}$/.test(asked)) return null;
  const names = new Intl.DisplayNames([locale], { type: "language" });
  return (
    <p className="border-b border-border bg-info-subtle px-4 py-2 text-sm text-fg">
      {t("ownLanguage", { asked: names.of(asked) ?? asked, spoken: names.of(language) ?? language })}
    </p>
  );
}
