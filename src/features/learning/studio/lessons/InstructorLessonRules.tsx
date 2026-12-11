"use client";
import { prerequisiteCycle } from "@/entities/instructor/courses/courseVersion.preview";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  OUTCOME_CATALOG,
  VERSION_PREVIEW_LEARNER,
} from "@/entities/instructor/courses/courseVersion.fixtures";
import {
  OUTCOME_FRAMEWORKS,
  PREREQUISITE_KINDS,
  VERSION_ACTIONS,
} from "@/entities/instructor/courses/courseVersion.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorCourse, InstructorError } from "@/entities/instructor/model/instructor.types";
import type {
  LessonRules,
  OutcomeFramework,
  Prerequisite,
  VersionContent,
} from "@/entities/instructor/courses/courseVersion.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function InstructorLessonRules({
  record,
  lessonId,
  content,
  readOnly,
}: {
  record: InstructorCourse;
  lessonId: string;
  content: VersionContent;
  readOnly: boolean;
}) {
  const t = useTranslations("instructor");
  const preview = useInstructorPreview();
  const draft = preview.rulesDraftFor(record, lessonId);
  const rules = readOnly ? (content.rules[lessonId] ?? { prerequisites: [], outcomeIds: [] }) : draft.value;
  const [target, setTarget] = useState(
    content.lessons.find((item) => item.id !== lessonId)?.id ?? content.lessons[0]?.id ?? "",
  );
  const [kind, setKind] = useState<Prerequisite["kind"]>(PREREQUISITE_KINDS.COMPLETED);
  const [score, setScore] = useState("");
  const [framework, setFramework] = useState<OutcomeFramework>(OUTCOME_FRAMEWORKS.CEFR);
  const [taxonomy, setTaxonomy] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<InstructorError | null>(null);
  const [saved, setSaved] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const dirty = JSON.stringify(rules) !== JSON.stringify(record.versioning.rules[lessonId]);
  const change = (value: LessonRules) => {
    preview.updateRulesDraft(record, lessonId, value);
    setSaved(false);
  };
  const targets = [
    ...content.lessons.map((item) => ({ value: item.id, label: item.title })),
    ...content.assessments.map((item) => ({ value: item.id, label: item.title })),
  ];
  const labelFor = (id: string) => targets.find((item) => item.value === id)?.label ?? t("rules.unavailable");
  const taxonomies = [
    ...new Set(
      OUTCOME_CATALOG.filter((item) => item.framework === framework).map((item) => item.taxonomyVersion),
    ),
  ];
  const selectedTaxonomy = taxonomies.includes(taxonomy) ? taxonomy : (taxonomies[0] ?? "");
  const candidates = OUTCOME_CATALOG.filter(
    (item) =>
      item.framework === framework &&
      item.taxonomyVersion === selectedTaxonomy &&
      item.label.toLowerCase().includes(search.toLowerCase()),
  );
  const cycle = prerequisiteCycle(content, lessonId, rules);
  const unlocked = rules.prerequisites.every((rule) =>
    rule.kind === PREREQUISITE_KINDS.SCORE
      ? (VERSION_PREVIEW_LEARNER.assessmentScores[rule.targetId] ?? -1) >= Number(rule.score)
      : VERSION_PREVIEW_LEARNER.completedLessonIds.includes(rule.targetId),
  );
  return (
    <section id="lesson-rules" className="min-w-0 rounded-card border border-border bg-surface p-5">
      <header>
        <h2 className="text-lg font-semibold">{t("rules.title")}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t("rules.description")}</p>
      </header>
      <h3 className="mt-5 text-sm font-semibold">{t("rules.prerequisites")}</h3>
      <p className="mt-1 text-xs text-fg-muted">{t("rules.combination")}</p>
      <ul className="mt-3 space-y-2">
        {rules.prerequisites.length ? (
          rules.prerequisites.map((rule) => (
            <li
              key={rule.targetId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border p-3"
            >
              <p className="min-w-0 text-sm break-words">
                {labelFor(rule.targetId)} · {t(`rules.kinds.${rule.kind}`)}{" "}
                {rule.kind === PREREQUISITE_KINDS.SCORE ? rule.score : null}
              </p>
              {!readOnly ? (
                <Button
                  size="sm"
                  variant="ghost"
                  label={t("rules.removeNamed", { name: labelFor(rule.targetId) })}
                  onClick={() =>
                    change({
                      ...rules,
                      prerequisites: rules.prerequisites.filter((item) => item.targetId !== rule.targetId),
                    })
                  }
                />
              ) : null}
            </li>
          ))
        ) : (
          <li className="text-sm text-fg-muted">{t("rules.noPrerequisites")}</li>
        )}
      </ul>
      {!readOnly ? (
        <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
          <Selector label={t("rules.target")} value={target} options={targets} onChange={setTarget} />
          <Selector
            label={t("rules.condition")}
            value={kind}
            options={Object.values(PREREQUISITE_KINDS).map((value) => ({
              value,
              label: t(`rules.kinds.${value}`),
            }))}
            onChange={(value) => {
              const found = Object.values(PREREQUISITE_KINDS).find((item) => item === value);
              if (found) setKind(found);
            }}
          />
          {kind === PREREQUISITE_KINDS.SCORE ? (
            <TextInput label={t("rules.score")} inputMode="numeric" value={score} onChange={setScore} />
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            className="self-end justify-self-start"
            label={t("rules.addRule")}
            isDisabled={!target || rules.prerequisites.some((item) => item.targetId === target)}
            onClick={() =>
              change({
                ...rules,
                prerequisites: [
                  ...rules.prerequisites,
                  { targetId: target, kind, score: kind === PREREQUISITE_KINDS.SCORE ? score : "" },
                ],
              })
            }
          />
        </div>
      ) : null}
      <details className="mt-4 rounded-control bg-canvas p-3">
        <summary className="cursor-pointer text-sm font-medium">{t("rules.learnerPreview")}</summary>
        <p className="mt-2 text-xs text-fg-muted">{t("rules.previewNote")}</p>
        <p className="mt-2 text-sm font-medium">{t(unlocked ? "rules.unlocked" : "rules.locked")}</p>
        <h4 className="mt-3 text-xs font-semibold">{t("rules.graph")}</h4>
        <ul className="mt-1 text-xs text-fg-muted">
          {content.lessons.map((item) => (
            <li key={item.id}>
              {t("rules.graphRow", {
                lesson: item.title,
                required:
                  (item.id === lessonId ? rules : content.rules[item.id])?.prerequisites
                    .map((rule) => labelFor(rule.targetId))
                    .join(" → ") || t("rules.noPrerequisites"),
              })}
            </li>
          ))}
        </ul>
      </details>
      <div className="mt-5 border-t border-border pt-5">
        <h3 className="text-sm font-semibold">{t("rules.outcomes")}</h3>
        <p className="mt-1 text-xs text-fg-muted">{t("rules.taxonomyNote")}</p>
        <ul className="mt-3 space-y-2">
          {rules.outcomeIds.map((id) => {
            const outcome = OUTCOME_CATALOG.find((item) => item.id === id);
            return (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-info-subtle p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{outcome?.label ?? t("rules.unavailable")}</p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {outcome ? `${outcome.level} · ${outcome.taxonomyVersion}` : t("rules.unavailable")}
                  </p>
                </div>
                {!readOnly ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("rules.removeOutcome")}
                    onClick={() =>
                      change({ ...rules, outcomeIds: rules.outcomeIds.filter((item) => item !== id) })
                    }
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
        {!readOnly ? (
          <div className="mt-4 flex min-w-0 flex-col gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Selector
                label={t("rules.framework")}
                value={framework}
                options={Object.values(OUTCOME_FRAMEWORKS).map((value) => ({
                  value,
                  label: t(`rules.frameworks.${value}`),
                }))}
                onChange={(value) => {
                  const found = Object.values(OUTCOME_FRAMEWORKS).find((item) => item === value);
                  if (found) {
                    setFramework(found);
                    setTaxonomy("");
                  }
                }}
              />
              <Selector
                label={t("rules.taxonomyVersion")}
                value={selectedTaxonomy}
                options={taxonomies.map((value) => ({ value, label: value }))}
                onChange={setTaxonomy}
              />
            </div>
            <TextInput label={t("rules.search")} value={search} onChange={setSearch} />
            <ul className="space-y-2">
              {candidates.map((item) => (
                <li key={item.id} className="rounded-control border border-border p-3">
                  <CheckboxInput
                    size="sm"
                    label={t("rules.outcomeChoice", {
                      level: item.level,
                      label: item.label,
                      state: t(item.active ? "rules.active" : "rules.retired"),
                    })}
                    value={rules.outcomeIds.includes(item.id)}
                    onChange={(value) =>
                      change({
                        ...rules,
                        outcomeIds: value
                          ? [...rules.outcomeIds, item.id]
                          : rules.outcomeIds.filter((id) => id !== item.id),
                      })
                    }
                  />
                </li>
              ))}
            </ul>
            {!candidates.length ? <p className="text-sm text-fg-muted">{t("rules.noMatches")}</p> : null}
          </div>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-4 rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      {cycle.length ? (
        <p role="status" className="mt-3 text-sm text-danger">
          {t("rules.cyclePath", { path: cycle.map(labelFor).join(" → ") })}
        </p>
      ) : null}
      {error === INSTRUCTOR_ERRORS.CONFLICT ? (
        <div className="mt-3">
          <p className="mb-2 text-sm text-fg-muted">
            {t("rules.savedComparison", {
              prerequisites:
                record.versioning.rules[lessonId]?.prerequisites
                  .map((rule) => labelFor(rule.targetId))
                  .join(", ") || t("rules.noPrerequisites"),
              outcomes:
                record.versioning.rules[lessonId]?.outcomeIds
                  .map(
                    (id) => OUTCOME_CATALOG.find((item) => item.id === id)?.label ?? t("rules.unavailable"),
                  )
                  .join(", ") || t("rules.unavailable"),
            })}
          </p>
          <CheckboxInput
            size="sm"
            value={reviewed}
            label={t("versions.reviewConflict")}
            onChange={(value) => {
              setReviewed(value);
              if (value) preview.reviewRulesDraft(record, lessonId);
            }}
          />
        </div>
      ) : null}
      {saved ? (
        <p role="status" className="mt-3 text-sm text-success">
          {t("rules.saved")}
        </p>
      ) : null}
      {!readOnly ? (
        <Button
          className="mt-4"
          size="sm"
          variant="primary"
          label={t("rules.save")}
          isDisabled={!dirty || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)}
          onClick={() => {
            const result = preview.applyVersion(
              {
                kind: VERSION_ACTIONS.RULES,
                courseSlug: record.course.slug,
                expectedRevision: draft.expectedRevision,
                draftId: record.versioning.draft?.id ?? "",
                lessonId,
                rules,
              },
              preview.generation,
            );
            if (!result.ok) {
              setError(result.error);
              setReviewed(false);
            } else {
              setError(null);
              setSaved(true);
            }
          }}
        />
      ) : null}
    </section>
  );
}
