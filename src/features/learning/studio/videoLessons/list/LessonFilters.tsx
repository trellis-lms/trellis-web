"use client";
import { useLocale, useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  LESSON_FILTER_ALL,
  LESSON_SORTS,
  LESSON_STATUS_FILTERS,
  type LessonFilter,
} from "@/entities/instructor/videoLessons/videoLessons.list";
import type { Locale } from "@/i18n/routing";
import { formatLanguage } from "@/shared/lib/format";

const SORTS = Object.values(LESSON_SORTS);

/** Search, status, language and order of the lesson list. */
export function LessonFilters({
  filter,
  languages,
  onChange,
}: {
  filter: LessonFilter;
  languages: readonly string[];
  onChange: (filter: LessonFilter) => void;
}) {
  const t = useTranslations("videoLessons.list"),
    locale = useLocale() as Locale;
  return (
    <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-5">
      <div className="col-span-2 min-w-0">
        <TextInput
          type="search"
          label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={filter.query}
          onChange={(query) => onChange({ ...filter, query })}
          autoComplete="off"
        />
      </div>
      <Selector
        label={t("statusLabel")}
        value={filter.status}
        onChange={(value) =>
          onChange({
            ...filter,
            status: LESSON_STATUS_FILTERS.find((status) => status === value) ?? LESSON_FILTER_ALL,
          })
        }
        options={LESSON_STATUS_FILTERS.map((status) => ({ value: status, label: t(`statuses.${status}`) }))}
      />
      <Selector
        label={t("languageLabel")}
        value={filter.language}
        onChange={(language) => onChange({ ...filter, language })}
        options={[
          { value: LESSON_FILTER_ALL, label: t("allLanguages") },
          ...languages.map((code) => ({ value: code, label: formatLanguage(code, locale) })),
        ]}
      />
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <Selector
          label={t("sortLabel")}
          value={filter.sort}
          onChange={(value) =>
            onChange({ ...filter, sort: SORTS.find((sort) => sort === value) ?? LESSON_SORTS.UPDATED })
          }
          options={SORTS.map((sort) => ({ value: sort, label: t(`sorts.${sort}`) }))}
        />
      </div>
    </div>
  );
}
