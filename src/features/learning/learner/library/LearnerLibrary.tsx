"use client";
import { PersonalRecallLibrary } from "../../shared/personalPrep/PersonalRecallLibrary";
import dynamic from "next/dynamic";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { IconTile } from "@/ui/primitives/IconTile";
import { Library, ArrowRight } from "@/ui/icons/lucide";
import { LEARNER_IDENTITIES } from "@/entities/learning/preview/learnerPreview.constants";
import {
  LIBRARY_DUE_FILTERS as D,
  LIBRARY_FILTER_ALL as ALL,
} from "@/entities/learning/library/practiceLibrary.constants";
import { SAVED_KINDS } from "@/entities/learning/library/library.types";
import { COURSE_LANGUAGES } from "@/entities/learning/learning.constants";
import { learnerCanReadSource } from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
const PersonalContent = dynamic(() =>
  import("../../shared/content/PersonalContentLibrary").then((module) => module.PersonalContentLibrary),
);
export function LearnerLibrary() {
  const tPacks = useTranslations("studyPacks");
  const tFoundation = useTranslations("importFirst.foundation");
  const [content, setContent] = useState(false);
  const t = useTranslations("learnerLibrary"),
    tLearning = useTranslations("learning"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const [search, setSearch] = useState(""),
    [kind, setKind] = useState<string>(ALL),
    [language, setLanguage] = useState<string>(ALL),
    [due, setDue] = useState<string>(ALL),
    [course, setCourse] = useState<string>(ALL);
  const owned = preview.model.library.filter(
    (item) => !item.personal && item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
  );
  const query = search.trim().toLocaleLowerCase();
  const items = owned.filter(
    (item) =>
      (!query || `${item.term} ${item.meaning}`.toLocaleLowerCase().includes(query)) &&
      (kind === ALL || item.kind === kind) &&
      (language === ALL || item.language === language) &&
      (course === ALL || item.sourceCourse === course) &&
      (due === D.ALL || (due === D.DUE ? item.dueAt <= preview.getNow() : item.dueAt > preview.getNow())),
  );
  if (content) return <PersonalContent onBack={() => setContent(false)} />;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Button variant="secondary" size="sm" label={tPacks("title")} href={STUDY_PACK_ROUTES.learning} />
      <Button variant="secondary" size="sm" label={tFoundation("myBanks")} onClick={() => setContent(true)} />
      <PersonalRecallLibrary />
      <header className="flex items-start gap-3 rounded-card border border-border bg-info-subtle p-5">
        <IconTile icon={Library} className="bg-surface" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-muted">{t("description")}</p>
        </div>
      </header>
      <Button className="self-start" variant="primary" size="sm" label={t("review")} href={R.review} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <TextInput label={t("search")} value={search} onChange={setSearch} hasClear />
        <Selector
          label={t("kind")}
          value={kind}
          onChange={setKind}
          options={[
            { value: ALL, label: t("all") },
            ...Object.values(SAVED_KINDS).map((value) => ({ value, label: t(`kinds.${value}`) })),
          ]}
        />
        <Selector
          label={t("language")}
          value={language}
          onChange={setLanguage}
          options={[
            { value: ALL, label: t("all") },
            ...Object.values(COURSE_LANGUAGES).map((value) => ({
              value,
              label: tLearning(`languages.${value}`),
            })),
          ]}
        />
        <Selector
          label={t("course")}
          value={course}
          onChange={setCourse}
          options={[
            { value: ALL, label: t("all") },
            ...Array.from(
              new Set(owned.map((item) => item.sourceCourse).filter((v): v is string => Boolean(v))),
            ).map((value) => ({
              value,
              label: value,
            })),
          ]}
        />
        <Selector
          label={t("due")}
          value={due}
          onChange={setDue}
          options={Object.values(D).map((value) => ({ value, label: t(`dueFilters.${value}`) }))}
        />
      </div>
      {!owned.length ? (
        <EmptyState title={t("empty")} description={t("emptyNote")} />
      ) : !items.length ? (
        <EmptyState title={t("noMatches")} description={t("noMatchesNote")} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {items.map((item) => {
            const source = preview.model.sources.find((source) => source.id === item.sourceId);
            const readable =
              source && learnerCanReadSource(preview.model, preview.persona, preview.access, source);
            return (
              <li
                key={item.id}
                className="grid min-w-0 gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="text-xs text-fg-brand">{t(`kinds.${item.kind}`)}</p>
                  <h2 className="mt-1 text-lg font-semibold break-words">{item.term}</h2>
                  <p className="mt-1 text-sm text-fg-muted">{item.meaning}</p>
                  <p className="mt-2 text-xs text-fg-muted">
                    {readable ? item.sourceCourse : t("sourceUnavailable")}
                  </p>
                  <p className="mt-1 text-xs text-fg-subtle">
                    {t("nextDue", { date: formatDateTime(item.dueAt, locale) })}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  label={t("open")}
                  endContent={<ArrowRight className="size-4" />}
                  href={R.libraryItem(item.id)}
                />
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs leading-relaxed text-fg-muted">{t("personalPolicy")}</p>
    </div>
  );
}
