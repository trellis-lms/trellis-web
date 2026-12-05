"use client";

import { fieldError } from "@/shared/lib/formStatus";
import { ArrowLeft } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { COURSE_LANGUAGES, type CourseLanguage } from "@/entities/learning/learning.constants";
import { LEVEL_FRAMEWORKS, type LevelFramework } from "@/entities/learning/learning.constants";
import { FRAMEWORK_LEVELS } from "@/entities/learning/studio/studio.fixtures";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { useOptionalInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { useRouter } from "@/i18n/navigation";
import { richTextPlain, richTextFromPlain } from "@/ui/editor/richText.document";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { TEACHING_CONTEXTS } from "@/entities/instructor/model/instructor.constants";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";

/**
 * M11 — creating a draft. The framework choice comes first and changes the level list outright:
 * CEFR and the Chinese curriculum are separate scales and never convert into each other (BR-12),
 * so offering one merged list would teach the wrong model from the first screen.
 */
export function CourseDraftForm() {
  const navigation = useWorkspaceNavigation();
  const preview = useOptionalInstructorPreview();
  const tBank = useTranslations("teaching.banks");
  const t = useTranslations("learning.studio.draft");
  const tLanguages = useTranslations("learning.languages");
  const tFrameworks = useTranslations("learning.levelFrameworks");

  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<CourseLanguage | undefined>(
    preview?.context === TEACHING_CONTEXTS.PERSONAL ? undefined : COURSE_LANGUAGES.CHINESE,
  );
  const [subject, setSubject] = useState("");
  const [framework, setFramework] = useState<LevelFramework>(LEVEL_FRAMEWORKS.CHINESE_CURRICULUM);
  const [level, setLevel] = useState("");
  const [summary, setSummary] = useState(() => richTextFromPlain(""));
  const router = useRouter();
  const tInstructor = useTranslations("instructor");
  const [error, setError] = useState<InstructorError | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const submitting = useRef(false);
  const levels = FRAMEWORK_LEVELS[framework];
  const titleError = isSubmitted && title.trim() === "" ? t("titleRequired") : undefined;
  const levelError = isSubmitted && language && level === "" ? t("levelRequired") : undefined;

  return (
    <section className="min-w-0 space-y-4">
      <Link
        href={STUDIO_ROUTES.studio}
        className="flex items-center gap-1 text-sm text-fg-muted hover:text-fg"
      >
        <Icon icon={ArrowLeft} size="sm" />
        {t("cancel")}
      </Link>

      <h1 className="text-2xl font-semibold text-fg">{t("title")}</h1>
      <p className="max-w-3xl text-sm text-fg-muted">{tBank("courseDescription")}</p>

      <form
        className="min-w-0 rounded-card border border-border bg-surface p-4 sm:p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setIsSubmitted(true);
          if (submitting.current || !preview || !title.trim() || (language ? !level : !subject.trim()))
            return;
          submitting.current = true;
          const result = preview.createCourse(
            {
              title,
              subject,
              language,
              framework: language ? framework : undefined,
              level: language ? level : undefined,
              summary: richTextPlain(summary),
              document: summary,
            },
            preview.generation,
          );
          if (!result.ok) {
            submitting.current = false;
            setError(result.error);
            return;
          }
          const created = result.model.courses.at(-1);
          navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, false);
          if (created) router.push(STUDIO_ROUTES.studioCourse(created.course.slug));
        }}
      >
        <FormLayout>
          <TextInput
            size="sm"
            label={t("titleLabel")}
            value={title}
            onChange={(value) => {
              setTitle(value);
              navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
            }}
            placeholder={
              preview?.context === TEACHING_CONTEXTS.PERSONAL
                ? tBank("courseTitlePlaceholder")
                : t("titlePlaceholder")
            }
            status={fieldError(titleError)}
            statusVariant="detached"
            width="100%"
          />

          <section className="grid min-w-0 gap-4 md:grid-cols-3">
            <TextInput
              size="sm"
              label={tBank("subject")}
              status={fieldError(
                isSubmitted && !language && !subject.trim() ? tBank("subjectRequired") : undefined,
              )}
              value={subject}
              onChange={(value) => {
                setSubject(value);
                navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
              }}
            />
            <Selector
              size="sm"
              label={tBank("languageStudy")}
              value={language ?? ""}
              onChange={(next) => {
                const language = Object.values(COURSE_LANGUAGES).find((value) => value === next);
                setLanguage(language);
                setFramework(
                  language === COURSE_LANGUAGES.ENGLISH
                    ? LEVEL_FRAMEWORKS.CEFR
                    : LEVEL_FRAMEWORKS.CHINESE_CURRICULUM,
                );
                setLevel("");
                navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
              }}
              width="100%"
              options={[
                { value: "", label: tBank("noLanguage") },
                ...Object.values(COURSE_LANGUAGES).map((value) => ({
                  value,
                  label: tLanguages(value),
                })),
              ]}
            />

            {language ? (
              <>
                <Selector
                  size="sm"
                  label={t("frameworkLabel")}
                  value={framework}
                  onChange={(next) => {
                    setFramework(next as LevelFramework);
                    navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
                    // Levels belong to one scale, so switching scales cannot keep the old choice.
                    setLevel("");
                  }}
                  width="100%"
                  options={Object.values(LEVEL_FRAMEWORKS).map((value) => ({
                    value,
                    label: tFrameworks(value),
                  }))}
                />

                <Selector
                  size="sm"
                  label={t("levelLabel")}
                  value={level}
                  onChange={(value) => {
                    setLevel(value);
                    navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
                  }}
                  status={fieldError(levelError)}
                  statusVariant="detached"
                  width="100%"
                  options={levels.map((value) => ({ value, label: value }))}
                />
              </>
            ) : null}
          </section>
          <p className="text-xs leading-relaxed text-fg-muted">
            {language ? t("frameworkNote") : tBank("subjectNote")}
          </p>
          <InstructorRichTextField
            id="course-create-summary"
            label={t("summaryLabel")}
            value={summary}
            onChange={(value) => {
              setSummary(value);
              navigation?.markDirty(STUDIO_ROUTES.studioNewCourse, true);
            }}
            assets={[]}
            size="sm"
          />
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {tInstructor(`errors.${error}`)}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" href={STUDIO_ROUTES.studio} label={t("cancel")} />
            <Button variant="primary" type="submit" label={t("create")} isDisabled={!preview?.canEdit} />
          </div>
        </FormLayout>
      </form>
    </section>
  );
}
