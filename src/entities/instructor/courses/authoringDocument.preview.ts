import { isRichDocument, richTextPlain, richAssetIds } from "@/ui/editor/richText.document";
import type { RichAsset, RichDocument } from "@/ui/editor/richText.types";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import type {
  InstructorActor,
  InstructorCourse,
  InstructorModel,
  InstructorResult,
} from "../model/instructor.types";
export const authoringAssetId = (slug: string) => `${slug}:course-cover`;
/** Approved illustration preset only; no uploaded/private resource URL is persisted in document JSON. */
export function authoringAssets(record: InstructorCourse, revoked: readonly string[] = []): RichAsset[] {
  return [
    {
      id: authoringAssetId(record.course.slug),
      title: record.course.title,
      src: "/images/courses/campus.jpg",
      available: !revoked.includes(authoringAssetId(record.course.slug)),
    },
  ];
}
export function validAuthoringDocument(value: unknown, slug: string): value is RichDocument {
  return isRichDocument(value, [authoringAssetId(slug)]);
}
export function saveCourseDocument(
  model: InstructorModel,
  command: { courseSlug: string; draftId: string; expectedRevision: number; document: RichDocument },
  actor: InstructorActor,
): InstructorResult {
  const record = model.courses.find(
    (item) => item.course.slug === command.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!record) return { ok: false, error: E.NOT_FOUND };
  if (
    !instructorCan(actor.persona, C.CONTENT_WRITE) ||
    !record.versioning.draft ||
    record.versioning.draft.id !== command.draftId
  )
    return { ok: false, error: E.FORBIDDEN };
  if (record.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (
    !validAuthoringDocument(command.document, command.courseSlug) ||
    !richTextPlain(command.document).trim() ||
    richAssetIds(command.document).some((id) => model.revokedAuthoringAssets.includes(id))
  )
    return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  return {
    ok: true,
    model: {
      ...model,
      courses: model.courses.map((item) =>
        item === record
          ? {
              ...item,
              revision: item.revision + 1,
              course: { ...item.course, descriptionDocument: structuredClone(command.document) },
              row: { ...item.row, updatedAt: INSTRUCTOR_NOW },
            }
          : item,
      ),
    },
  };
}
