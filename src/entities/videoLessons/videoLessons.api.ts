import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { withoutNulls } from "@/shared/lib/withoutNulls";
import { VIDEO_LESSONS_API as API } from "./videoLessons.constants";
import type {
  AssignmentStudentDto,
  AssignVideoLessonBody,
  ChangeDueBody,
  ClassCardFiguresDto,
  LessonAnswerBody,
  LessonAnswerDto,
  LessonContentBody,
  LessonDraftDto,
  MyLessonProgressDto,
  MyVideoAssignmentDto,
  RemindBody,
  ReminderDto,
  RosterQuery,
  RosterStudentPageDto,
  VideoAssignmentDetailDto,
  VideoAssignmentDto,
  VideoAssignmentPageDto,
  VideoLessonDto,
  VideoLessonPageDto,
  VideoLessonQuery,
  VideoLessonTotalsDto,
} from "./videoLessons.types";

/** A lesson's version is its strong ETag. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });
const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

export const videoLessonsApi = {
  lessons: (query: VideoLessonQuery, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<VideoLessonPageDto>(API.LESSONS, { params: { ...query, first, after }, signal }).then(withoutNulls),
  totals: (signal?: AbortSignal) => get<VideoLessonTotalsDto>(API.TOTALS, { signal }).then(withoutNulls),
  lesson: (id: string, signal?: AbortSignal) =>
    get<VideoLessonDto>(API.LESSON, { pathParams: { id }, signal }).then(withoutNulls),
  create: (body: LessonContentBody, key: string) =>
    post<VideoLessonDto>(API.LESSONS, body, { headers: idempotency(key) }).then(withoutNulls),
  saveDraft: (id: string, version: number, body: LessonContentBody) =>
    put<LessonDraftDto>(API.DRAFT, body, { pathParams: { id }, headers: ifMatch(version) }),
  dropDraft: (id: string, version: number) =>
    del<undefined>(API.DRAFT, { pathParams: { id }, headers: ifMatch(version) }),
  save: (id: string, version: number, body: LessonContentBody) =>
    post<VideoLessonDto>(API.REVISIONS, body, { pathParams: { id }, headers: ifMatch(version) }).then(
      withoutNulls,
    ),
  reportEmbedding: (id: string, refused: boolean) =>
    put<undefined>(API.EMBEDDING, { refused }, { pathParams: { id } }),

  assignmentsOfLesson: (id: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<VideoAssignmentPageDto>(API.LESSON_ASSIGNMENTS, {
      pathParams: { id },
      params: { first, after },
      signal,
    }).then(withoutNulls),
  assignmentsOfClass: (classId: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<VideoAssignmentPageDto>(API.ASSIGNMENTS, { params: { classId, first, after }, signal }).then(
      withoutNulls,
    ),
  students: (
    id: string,
    query: RosterQuery,
    first: number,
    after: string | undefined,
    signal?: AbortSignal,
  ) =>
    get<RosterStudentPageDto>(API.STUDENTS, {
      pathParams: { id },
      params: { q: query.q || undefined, status: query.status, first, after },
      signal,
    }).then(withoutNulls),
  cardFiguresOfClass: (classId: string, signal?: AbortSignal) =>
    get<ClassCardFiguresDto>(API.CARD_FIGURES, { params: { classId }, signal }).then(withoutNulls),
  assign: (id: string, body: AssignVideoLessonBody, key: string) =>
    post<VideoAssignmentDto>(API.LESSON_ASSIGNMENTS, body, {
      pathParams: { id },
      headers: idempotency(key),
    }).then(withoutNulls),
  assignment: (id: string, signal?: AbortSignal) =>
    get<VideoAssignmentDetailDto>(API.ASSIGNMENT, { pathParams: { id }, signal }).then(withoutNulls),
  student: (id: string, studentId: string, signal?: AbortSignal) =>
    get<AssignmentStudentDto>(API.STUDENT, { pathParams: { id, studentId }, signal }).then(withoutNulls),
  remind: (id: string, body: RemindBody, key: string) =>
    post<ReminderDto>(API.REMINDERS, body, { pathParams: { id }, headers: idempotency(key) }),

  changeDue: (id: string, body: ChangeDueBody) =>
    put<VideoAssignmentDto>(API.DUE_DATE, body, { pathParams: { id } }).then(withoutNulls),
  cancel: (id: string) =>
    post<VideoAssignmentDto>(API.CANCEL, undefined, { pathParams: { id } }).then(withoutNulls),

  mine: (id: string, signal?: AbortSignal) =>
    get<MyVideoAssignmentDto>(API.MINE, { pathParams: { id }, signal }).then(withoutNulls),
  watched: (id: string, cueIndex: number) =>
    put<MyLessonProgressDto>(API.MY_WATCHED, undefined, {
      pathParams: { id, cueIndex: String(cueIndex) },
    }).then(withoutNulls),
  answer: (id: string, cueIndex: number, body: LessonAnswerBody, signal?: AbortSignal) =>
    post<LessonAnswerDto>(API.MY_ANSWERS, body, {
      pathParams: { id, cueIndex: String(cueIndex) },
      signal,
    }).then(withoutNulls),
  saveWord: (id: string, wordId: string) =>
    put<MyLessonProgressDto>(API.MY_WORD, undefined, { pathParams: { id, wordId } }).then(withoutNulls),
  removeWord: (id: string, wordId: string) =>
    del<MyLessonProgressDto>(API.MY_WORD, { pathParams: { id, wordId } }).then(withoutNulls),
};
