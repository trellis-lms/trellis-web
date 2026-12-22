import { normalizeAnswer } from "@/entities/learning/review/review.selectors";
import type { InstructorModel } from "../model/instructor.types";
import { ROSTER_STATUSES } from "./videoLessons.constants";
import { assignedLesson, assignmentStandings, lessonFigures } from "./videoLessons.selectors";
import type { VideoLessonFigures } from "./videoLessons.selectors";
import type { VideoAssignment, VideoLesson } from "./videoLessons.types";

export const LESSON_STATUSES = {
  DRAFT: "draft",
  UNASSIGNED: "unassigned",
  ACTIVE: "active",
  ENDED: "ended",
} as const;
export type LessonStatus = (typeof LESSON_STATUSES)[keyof typeof LESSON_STATUSES];

export const LESSON_FILTER_ALL = "all";
/** Not a status of its own: a running or an ended lesson can both have students past the due date. */
export const LESSON_FILTER_OVERDUE = "overdue";
export type LessonStatusFilter = LessonStatus | typeof LESSON_FILTER_ALL | typeof LESSON_FILTER_OVERDUE;
export const LESSON_STATUS_FILTERS: readonly LessonStatusFilter[] = [
  LESSON_FILTER_ALL,
  ...Object.values(LESSON_STATUSES),
  LESSON_FILTER_OVERDUE,
];

export const LESSON_SORTS = { UPDATED: "updated", DUE: "due", TITLE: "title" } as const;
export type LessonSort = (typeof LESSON_SORTS)[keyof typeof LESSON_SORTS];

export type LessonFilter = {
  query: string;
  status: LessonStatusFilter;
  /** A content language, or `LESSON_FILTER_ALL`. */
  language: string;
  sort: LessonSort;
};
export const DEFAULT_LESSON_FILTER: LessonFilter = {
  query: "",
  status: LESSON_FILTER_ALL,
  language: LESSON_FILTER_ALL,
  sort: LESSON_SORTS.UPDATED,
};

export type LessonListItem = {
  lesson: VideoLesson;
  status: LessonStatus;
  figures: VideoLessonFigures;
  /** Students past the due date who have not finished, over every assignment. */
  overdue: number;
  /** The assignment a teacher cares about now: the running one due first, else the one that ended last. */
  current: VideoAssignment | undefined;
  /** The classes of every assignment, as the figures and the overdue count cover them all. */
  classNames: string[];
};

export function lessonListItems(model: InstructorModel, ownerId: string, nowIso: string): LessonListItem[] {
  const now = Date.parse(nowIso);
  return model.videoLessons
    .filter((lesson) => lesson.ownerId === ownerId)
    .map((lesson) => {
      const assignments = model.videoAssignments
        .filter((item) => item.lessonId === lesson.id)
        .toSorted((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
      const running = assignments.filter((item) => Date.parse(item.dueAt) >= now);
      const current = running[0] ?? assignments.at(-1);
      const status = lesson.isDraft
        ? LESSON_STATUSES.DRAFT
        : !current
          ? LESSON_STATUSES.UNASSIGNED
          : running.length
            ? LESSON_STATUSES.ACTIVE
            : LESSON_STATUSES.ENDED;
      return {
        lesson,
        status,
        current,
        figures: lessonFigures(model, lesson, nowIso),
        overdue: assignments
          .flatMap((item) => assignmentStandings(model, item, assignedLesson(model, item) ?? lesson, nowIso))
          .filter((row) => row.status === ROSTER_STATUSES.OVERDUE).length,
        classNames: model.teachingCohorts
          // Every class the figures count, so "4/11" is never read as one class's own.
          .filter((cohort) => assignments.some((item) => item.cohortIds.includes(cohort.id)))
          .map((cohort) => cohort.name),
      };
    });
}

function hasStatus(item: LessonListItem, status: LessonStatusFilter): boolean {
  if (status === LESSON_FILTER_ALL) return true;
  return status === LESSON_FILTER_OVERDUE ? item.overdue > 0 : item.status === status;
}

/** Search ignores case and accents; it covers the title, the channel or file, and the classes. */
export function filterLessons(items: readonly LessonListItem[], filter: LessonFilter): LessonListItem[] {
  const needle = normalizeAnswer(filter.query);
  const kept = items.filter(
    (item) =>
      hasStatus(item, filter.status) &&
      (filter.language === LESSON_FILTER_ALL || item.lesson.language === filter.language) &&
      [item.lesson.title, item.lesson.channel, item.lesson.uploadName ?? "", ...item.classNames].some(
        (text) => normalizeAnswer(text).includes(needle),
      ),
  );
  const newestFirst = (a: LessonListItem, b: LessonListItem) =>
    Date.parse(b.lesson.updatedAt) - Date.parse(a.lesson.updatedAt);
  return kept.toSorted((a, b) => {
    if (filter.sort === LESSON_SORTS.TITLE) return a.lesson.title.localeCompare(b.lesson.title);
    if (filter.sort === LESSON_SORTS.DUE) return dueRank(a) - dueRank(b) || newestFirst(a, b);
    return newestFirst(a, b);
  });
}

/** Running lessons by their next due date; anything without one comes after them. */
function dueRank({ status, current }: LessonListItem): number {
  return status === LESSON_STATUSES.ACTIVE && current ? Date.parse(current.dueAt) : Number.MAX_SAFE_INTEGER;
}
