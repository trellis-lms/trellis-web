import { MATERIAL_STATES } from "../materials/material.constants";
import { documentEligible } from "../materials/material.selectors";
import type { LearningDocument, LessonWithdrawal } from "../materials/material.types";
import type { AuthoredQuestion } from "../questions/questionAuthoring.types";
import { validateQuestionPayload } from "../questions/questionAuthoring.validation";
import { DATASET_LICENSES, RIGHTS_STATES } from "@/entities/adminContent/adminContent.constants";
import { createContentModel } from "@/entities/adminContent/adminContent.fixtures";
import { PUBLISH_STATES } from "@/entities/learning/studio/studio.constants";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES,
} from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import {
  COURSE_VERSION_STATES,
  PREFLIGHT_CHECKS,
  PREREQUISITE_KINDS,
  PREREQUISITE_SCORE_MAX,
  PREREQUISITE_SCORE_MIN,
  VERSION_ACTIONS,
  VERSION_AUTHOR,
  VERSION_ERRORS,
} from "./courseVersion.constants";
import { OUTCOME_CATALOG } from "./courseVersion.fixtures";
import type {
  InstructorActor,
  InstructorCourse,
  InstructorModel,
  InstructorResult,
} from "../model/instructor.types";
import type {
  LessonRules,
  PreflightCheck,
  VersionCommand,
  VersionContent,
  VersionError,
} from "./courseVersion.types";

export function workingVersionContent(record: InstructorCourse): VersionContent {
  return {
    course: record.course,
    lessons: record.lessons,
    rules: record.versioning.rules,
    sourceReference: record.sourceReference,
    assessments: record.versioning.assessments,
  };
}
export function versionContent(record: InstructorCourse, id: string): VersionContent | undefined {
  return record.versioning.draft?.id === id
    ? workingVersionContent(record)
    : record.versioning.history.find((item) => item.id === id)?.content;
}
export function prerequisiteCycle(content: VersionContent, lessonId: string, rules: LessonRules): string[] {
  const all = { ...content.rules, [lessonId]: rules };
  function walk(id: string, path: string[]): string[] {
    const position = path.indexOf(id);
    if (position !== -1) return [...path.slice(position), id];
    for (const rule of all[id]?.prerequisites ?? []) {
      const cycle = walk(
        content.assessments.find((item) => item.id === rule.targetId)?.lessonId ?? rule.targetId,
        [...path, id],
      );
      if (cycle.length) return cycle;
    }
    return [];
  }
  for (const lesson of content.lessons) {
    const cycle = walk(lesson.id, []);
    if (cycle.length) return cycle;
  }
  return [];
}
export function validateLessonRules(
  content: VersionContent,
  lessonId: string,
  rules: LessonRules,
): VersionError | null {
  if (!content.lessons.some((item) => item.id === lessonId)) return VERSION_ERRORS.TARGET;
  for (const rule of rules.prerequisites) {
    const lesson = content.lessons.find((item) => item.id === rule.targetId);
    const assessment = content.assessments.find((item) => item.id === rule.targetId);
    if ((!lesson && !assessment) || (rule.kind === PREREQUISITE_KINDS.SCORE && !assessment))
      return VERSION_ERRORS.TARGET;
    if (rule.targetId === lessonId || assessment?.lessonId === lessonId) return VERSION_ERRORS.SELF;
    if (
      rule.kind === PREREQUISITE_KINDS.SCORE &&
      (!rule.score.trim() ||
        !Number.isInteger(Number(rule.score)) ||
        Number(rule.score) < PREREQUISITE_SCORE_MIN ||
        Number(rule.score) > PREREQUISITE_SCORE_MAX)
    )
      return VERSION_ERRORS.SCORE;
  }
  if (prerequisiteCycle(content, lessonId, rules).length) return VERSION_ERRORS.CYCLE;
  if (!rules.outcomeIds.length) return VERSION_ERRORS.TAXONOMY;
  for (const id of rules.outcomeIds) {
    const outcome = OUTCOME_CATALOG.find((item) => item.id === id);
    if (!outcome || !outcome.active) return VERSION_ERRORS.TAXONOMY;
    if (outcome.language !== content.course.language) return VERSION_ERRORS.LANGUAGE;
  }
  return null;
}
export function coursePreflight(
  record: InstructorCourse,
  hasUnsaved: boolean,
  questions: readonly AuthoredQuestion[],
  documents: readonly LearningDocument[] = [],
  withdrawals: readonly LessonWithdrawal[] = [],
): PreflightCheck[] {
  const content = workingVersionContent(record);
  const source = createContentModel().datasets.find(
    (item) => item.id === record.sourceReference?.datasetId && item.scope === record.scope,
  );
  const reviewedSource = documents.find(
    (item) =>
      item.courseSlug === record.course.slug &&
      item.sourceId === record.sourceReference?.datasetId &&
      item.version === record.sourceReference?.version,
  );
  return [
    {
      id: PREFLIGHT_CHECKS.CONTENT,
      passed:
        content.lessons.length > 0 &&
        content.lessons.every(
          (item) =>
            Boolean(item.title.trim() && item.description.trim()) &&
            Number.isInteger(item.durationMinutes) &&
            item.durationMinutes > 0,
        ),
    },
    {
      id: PREFLIGHT_CHECKS.RULES,
      passed:
        content.lessons.length > 0 &&
        content.lessons.every(
          (item) =>
            validateLessonRules(
              content,
              item.id,
              content.rules[item.id] ?? { prerequisites: [], outcomeIds: [] },
            ) === null,
        ),
    },
    {
      id: PREFLIGHT_CHECKS.SOURCE,
      passed:
        !withdrawals.some(
          (item) =>
            item.courseSlug === record.course.slug &&
            record.lessons.some((lesson) => lesson.id === item.lessonId),
        ) &&
        Boolean(
          reviewedSource
            ? reviewedSource.state === MATERIAL_STATES.APPROVED && documentEligible(reviewedSource)
            : source &&
                source.rights === RIGHTS_STATES.APPROVED &&
                source.license !== DATASET_LICENSES.UNKNOWN &&
                source.versions.some((version) => version.version === record.sourceReference?.version),
        ),
    },
    {
      id: PREFLIGHT_CHECKS.ASSESSMENTS,
      passed: content.assessments.every(
        (item) =>
          item.ready &&
          item.questionRevisionIds.length > 0 &&
          item.questionRevisionIds.every((id) =>
            questions.some(
              (question) =>
                question.courseSlug === record.course.slug &&
                question.revisions.some(
                  (revision) =>
                    revision.id === id &&
                    revision.payload.language === record.course.language &&
                    validateQuestionPayload(revision.payload) === null,
                ),
            ),
          ),
      ),
    },
    { id: PREFLIGHT_CHECKS.SAVED, passed: !hasUnsaved },
  ];
}
export function applyVersionCommand(
  model: InstructorModel,
  command: VersionCommand,
  actor: InstructorActor,
): InstructorResult {
  const record = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!record) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  const capability =
    command.kind === VERSION_ACTIONS.PUBLISH
      ? INSTRUCTOR_CAPABILITIES.COURSE_PUBLISH
      : INSTRUCTOR_CAPABILITIES.CONTENT_WRITE;
  if (!instructorCan(actor.persona, capability)) return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  if (record.revision !== command.expectedRevision) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  if (
    command.kind !== VERSION_ACTIONS.CREATE &&
    (!record.versioning.draft || record.versioning.draft.id !== command.draftId)
  )
    return { ok: false, error: VERSION_ERRORS.LOCKED };
  let next: InstructorCourse;
  if (command.kind === VERSION_ACTIONS.CREATE) {
    if (record.versioning.draft) return { ok: false, error: VERSION_ERRORS.EXISTS };
    const source = record.versioning.history.find((item) => item.id === command.sourceVersionId);
    if (!source) return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
    if (!command.summary.trim() || !command.confirmed) return { ok: false, error: VERSION_ERRORS.SUMMARY };
    const content = structuredClone(source.content);
    const number = Math.max(...record.versioning.history.map((item) => item.number)) + 1;
    const course = { ...content.course, publishState: PUBLISH_STATES.DRAFT };
    next = {
      ...record,
      lessons: content.lessons,
      sourceReference: content.sourceReference,
      course,
      revision: record.revision + 1,
      lessonRevisions: Object.fromEntries(content.lessons.map((lesson) => [lesson.id, 1])),
      versioning: {
        ...record.versioning,
        rules: content.rules,
        assessments: content.assessments,
        draft: {
          id: `${course.slug}:v${number}`,
          number,
          baseVersionId: source.id,
          summary: command.summary.trim(),
        },
      },
      row: { ...record.row, publishState: PUBLISH_STATES.DRAFT, updatedAt: INSTRUCTOR_NOW },
    };
  } else if (command.kind === VERSION_ACTIONS.RULES) {
    const error = validateLessonRules(workingVersionContent(record), command.lessonId, command.rules);
    if (error) return { ok: false, error };
    next = {
      ...record,
      revision: record.revision + 1,
      versioning: {
        ...record.versioning,
        rules: { ...record.versioning.rules, [command.lessonId]: structuredClone(command.rules) },
      },
      row: { ...record.row, updatedAt: INSTRUCTOR_NOW },
    };
  } else {
    if (
      !command.confirmed ||
      !coursePreflight(
        record,
        command.hasUnsaved,
        model.questionBank,
        model.learningDocuments,
        model.withdrawals,
      ).every((item) => item.passed)
    )
      return { ok: false, error: VERSION_ERRORS.PREFLIGHT };
    const draft = record.versioning.draft;
    if (!draft) return { ok: false, error: VERSION_ERRORS.LOCKED };
    const course = { ...record.course, publishState: PUBLISH_STATES.PUBLISHED };
    const snapshot = {
      ...draft,
      state: COURSE_VERSION_STATES.PUBLISHED,
      at: INSTRUCTOR_NOW,
      author: VERSION_AUTHOR,
      content: structuredClone({ ...workingVersionContent(record), course }),
    };
    next = {
      ...record,
      course,
      revision: record.revision + 1,
      versioning: { ...record.versioning, draft: null, history: [...record.versioning.history, snapshot] },
      row: {
        ...record.row,
        publishState: PUBLISH_STATES.PUBLISHED,
        versionCount: record.versioning.history.length + 1,
        updatedAt: INSTRUCTOR_NOW,
      },
    };
  }
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  return {
    ok: true,
    model: { ...model, courses: model.courses.map((item) => (item === record ? next : item)) },
  };
}
