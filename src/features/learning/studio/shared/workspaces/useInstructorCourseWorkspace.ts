"use client";
import { useLatest } from "@/shared/hooks/useLatest";
import { useState } from "react";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { InstructorContextValue } from "../preview/InstructorPreviewContext";
import {
  instructorCan,
  instructorCanReadCourse,
  saveInstructorLesson,
} from "@/entities/instructor/model/instructor.preview";
import { applyVersionCommand } from "@/entities/instructor/courses/courseVersion.preview";
import { VERSION_ACTIONS } from "@/entities/instructor/courses/courseVersion.constants";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
} from "@/entities/instructor/model/instructor.constants";
import type {
  InstructorCourse,
  InstructorResult,
  LessonEdit,
  SaveInstructorLesson,
} from "@/entities/instructor/model/instructor.types";
import type { LessonRules, VersionCommand } from "@/entities/instructor/courses/courseVersion.types";
import type { StudioLessonDraft } from "@/entities/learning/studio/studio.types";
function initialEdit(lesson: StudioLessonDraft): LessonEdit {
  return { ...lesson, duration: String(lesson.durationMinutes) };
}
const lessonKey = (record: InstructorCourse, id: string) =>
  `${record.course.slug}:${record.versioning.draft?.id}:${id}`;
type RulesDraft = { value: LessonRules; expectedRevision: number };
type LessonDraft = { value: LessonEdit; expectedRevision: number };
export function useInstructorCourseWorkspace(
  store: InstructorPreviewStore,
  documents: {
    hasUnsaved: (record: InstructorCourse) => boolean;
    hasUnsavedCurrent: (record: InstructorCourse) => boolean;
  },
) {
  const { persona } = store;

  const [drafts, setDrafts] = useState<Record<string, LessonDraft>>({}),
    [ruleDrafts, setRuleDrafts] = useState<Record<string, RulesDraft>>({}),
    [selected, setSelected] = useState<Record<string, string>>({}),
    [versions, setVersions] = useState<Record<string, string>>({});
  const canRead = (record: InstructorCourse) => instructorCanReadCourse(persona, record),
    canEdit = instructorCan(persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE);

  function draftFor(record: InstructorCourse, lesson: StudioLessonDraft): LessonDraft {
    return (
      drafts[lessonKey(record, lesson.id)] ?? {
        value: initialEdit(lesson),
        expectedRevision: record.lessonRevisions[lesson.id] ?? record.revision,
      }
    );
  }
  function updateDraft(record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) {
    if (
      !instructorCanReadCourse(store.getActor().persona, record) ||
      !instructorCan(store.getActor().persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)
    ) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record, lesson.id);
      return {
        ...previous,
        [key]: {
          value,
          expectedRevision:
            previous[key]?.expectedRevision ?? record.lessonRevisions[lesson.id] ?? record.revision,
        },
      };
    });
  }
  function reviewDraft(record: InstructorCourse, lesson: StudioLessonDraft) {
    const latest = store
      .getModel()
      .courses.find(
        (item) =>
          item.course.slug === record.course.slug && instructorCanReadCourse(store.getActor().persona, item),
      );
    if (!latest || !instructorCan(store.getActor().persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)) {
      return;
    }
    const revision = latest.lessonRevisions[lesson.id];
    if (revision === undefined) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record, lesson.id);
      const draft = previous[key];
      return draft ? { ...previous, [key]: { ...draft, expectedRevision: revision } } : previous;
    });
  }
  function save(command: SaveInstructorLesson, expectedGeneration: number): InstructorResult {
    if (expectedGeneration !== store.getGeneration()) {
      return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    }
    const requestedOutcome = store.getActor().outcome;
    store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    const result = saveInstructorLesson(store.getModel(), command, {
      persona: store.getActor().persona,
      outcome: requestedOutcome,
    });
    if (result.ok) {
      store.commit(result.model);
      setDrafts((previous) => {
        const target = `${command.courseSlug}:${command.draftId}:${command.lesson.id}`;
        return Object.fromEntries(Object.entries(previous).filter(([key]) => key !== target));
      });
    }
    return result;
  }
  function rulesDraftFor(record: InstructorCourse, lessonId: string): RulesDraft {
    return (
      ruleDrafts[lessonKey(record, lessonId)] ?? {
        value: record.versioning.rules[lessonId] ?? { prerequisites: [], outcomeIds: [] },
        expectedRevision: record.revision,
      }
    );
  }
  const live = useLatest({ drafts, ruleDrafts });
  function hasUnsaved(
    record: InstructorCourse,
    source = { drafts, ruleDrafts },
    documentDirty = documents.hasUnsaved(record),
  ): boolean {
    return (
      documentDirty ||
      record.lessons.some((lesson) => {
        const input = source.drafts[lessonKey(record, lesson.id)]?.value;
        const rules = source.ruleDrafts[lessonKey(record, lesson.id)]?.value;
        return (
          Boolean(
            input &&
            (input.title !== lesson.title ||
              input.description !== lesson.description ||
              JSON.stringify(input.descriptionDocument ?? richTextFromPlain(input.description)) !==
                JSON.stringify(lesson.descriptionDocument ?? richTextFromPlain(lesson.description)) ||
              input.kind !== lesson.kind ||
              input.duration !== String(lesson.durationMinutes)),
          ) || Boolean(rules && JSON.stringify(rules) !== JSON.stringify(record.versioning.rules[lesson.id]))
        );
      })
    );
  }
  function applyVersion(command: VersionCommand, expectedGeneration: number): InstructorResult {
    if (expectedGeneration !== store.getGeneration()) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const record = store.getModel().courses.find((item) => item.course.slug === command.courseSlug);
    const nextCommand =
      command.kind === VERSION_ACTIONS.PUBLISH && record
        ? { ...command, hasUnsaved: hasUnsaved(record, live.current, documents.hasUnsavedCurrent(record)) }
        : command;
    const result = applyVersionCommand(store.getModel(), nextCommand, {
      persona: store.getActor().persona,
      outcome: store.getActor().outcome,
    });
    store.setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok) {
      store.commit(result.model);
      if (command.kind === VERSION_ACTIONS.RULES) {
        setRuleDrafts((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(
              ([key]) => key !== `${command.courseSlug}:${command.draftId}:${command.lessonId}`,
            ),
          ),
        );
      } else {
        setVersions((previous) =>
          Object.fromEntries(Object.entries(previous).filter(([key]) => key !== command.courseSlug)),
        );
      }
    }
    return result;
  }

  const api: Pick<
    InstructorContextValue,
    | "canRead"
    | "canEdit"
    | "selectedLesson"
    | "selectLesson"
    | "draftFor"
    | "updateDraft"
    | "save"
    | "reviewDraft"
    | "selectedVersion"
    | "selectVersion"
    | "rulesDraftFor"
    | "updateRulesDraft"
    | "reviewRulesDraft"
    | "hasUnsaved"
    | "applyVersion"
  > = {
    canRead,
    canEdit,
    selectedLesson: (record) => selected[record.course.slug] ?? record.lessons[0]?.id,
    selectLesson: (record, id) => {
      if (canRead(record) && record.lessons.some((item) => item.id === id)) {
        setSelected((previous) => ({ ...previous, [record.course.slug]: id }));
      }
    },
    draftFor,
    updateDraft,
    save,
    reviewDraft,
    selectedVersion: (record) =>
      versions[record.course.slug] ??
      record.versioning.draft?.id ??
      record.versioning.history.at(-1)?.id ??
      "",
    selectVersion: (record, id) => {
      if (
        canRead(record) &&
        (record.versioning.draft?.id === id || record.versioning.history.some((item) => item.id === id))
      )
        setVersions((previous) => ({ ...previous, [record.course.slug]: id }));
    },
    rulesDraftFor,
    updateRulesDraft: (record, lessonId, value) => {
      if (!canRead(record) || !canEdit || !record.versioning.draft) return;
      const key = lessonKey(record, lessonId);
      setRuleDrafts((previous) => ({
        ...previous,
        [key]: { value, expectedRevision: previous[key]?.expectedRevision ?? record.revision },
      }));
    },
    reviewRulesDraft: (record, lessonId) => {
      const key = lessonKey(record, lessonId);
      setRuleDrafts((previous) =>
        previous[key]
          ? { ...previous, [key]: { ...previous[key], expectedRevision: record.revision } }
          : previous,
      );
    },
    hasUnsaved,
    applyVersion,
  };
  return {
    api,
    clear: () => {
      setDrafts({});
      setRuleDrafts({});
      setSelected({});
      setVersions({});
    },
  };
}
