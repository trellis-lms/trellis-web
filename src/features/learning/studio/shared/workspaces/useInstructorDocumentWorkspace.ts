"use client";
import { useState } from "react";
import { useLatest } from "@/shared/hooks/useLatest";
import { richTextFromPlain } from "@/ui/editor/richText.document";
import { saveCourseDocument } from "@/entities/instructor/courses/authoringDocument.preview";
import { instructorCan, instructorCanReadCourse } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import type { InstructorCourse } from "@/entities/instructor/model/instructor.types";
import type { RichDocument } from "@/ui/editor/richText.types";
import type { InstructorContextValue } from "../preview/InstructorPreviewContext";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
type Draft = { value: RichDocument; expectedRevision: number };
const key = (record: InstructorCourse) => `${record.course.slug}:${record.versioning.draft?.id}`;
const initial = (record: InstructorCourse) =>
  record.course.descriptionDocument ?? richTextFromPlain(record.course.title);
function unsaved(record: InstructorCourse, drafts: Record<string, Draft>): boolean {
  const draft = drafts[key(record)];
  return Boolean(draft && JSON.stringify(draft.value) !== JSON.stringify(initial(record)));
}
export function useInstructorDocumentWorkspace(store: InstructorPreviewStore) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const latest = useLatest(drafts);
  const api: Pick<
    InstructorContextValue,
    "courseDocumentDraft" | "updateCourseDocument" | "reviewCourseDocument" | "applyCourseDocument"
  > = {
    courseDocumentDraft: (record) =>
      drafts[key(record)] ?? { value: initial(record), expectedRevision: record.revision },
    updateCourseDocument: (record, value) => {
      if (
        !record.versioning.draft ||
        !instructorCanReadCourse(store.getActor().persona, record) ||
        !instructorCan(store.getActor().persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)
      )
        return;
      setDrafts((previous) => ({
        ...previous,
        [key(record)]: {
          value,
          expectedRevision: previous[key(record)]?.expectedRevision ?? record.revision,
        },
      }));
    },
    reviewCourseDocument: (record) =>
      setDrafts((previous) => {
        const id = key(record);
        const draft = previous[id];
        return draft ? { ...previous, [id]: { ...draft, expectedRevision: record.revision } } : previous;
      }),
    applyCourseDocument: (command, generation) => {
      const result = store.run(command, generation, saveCourseDocument);
      if (result.ok)
        setDrafts((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(([id]) => id !== `${command.courseSlug}:${command.draftId}`),
          ),
        );
      return result;
    },
  };
  return {
    api,
    hasUnsaved: (record: InstructorCourse) => unsaved(record, drafts),
    hasUnsavedCurrent: (record: InstructorCourse) => unsaved(record, latest.current),
    clear: () => setDrafts({}),
  };
}
