import { get, post, put } from "@/shared/api/http";
import { MOCK_EXAM_API, MOCK_HISTORY_PAGE_SIZE } from "./mockExam.constants";
import type { MockAnswersBody, MockExam, MockExamPage, StartMockExamBody } from "./mockExam.types";

/** Mock exams of the learner's own set. Anyone else's answers 404. */
export const mockExamApi = {
  list: (setId: string, page: number, signal?: AbortSignal) =>
    get<MockExamPage>(MOCK_EXAM_API.EXAMS, {
      pathParams: { id: setId },
      params: { page, size: MOCK_HISTORY_PAGE_SIZE },
      signal,
    }),
  exam: (setId: string, examId: string, signal?: AbortSignal) =>
    get<MockExam>(MOCK_EXAM_API.EXAM, { pathParams: { id: setId, examId }, signal }),
  /** The body's client id makes a resend of the same start one exam. */
  start: (setId: string, body: StartMockExamBody) =>
    post<MockExam>(MOCK_EXAM_API.EXAMS, body, { pathParams: { id: setId } }),
  save: (setId: string, examId: string, body: MockAnswersBody) =>
    put<MockExam>(MOCK_EXAM_API.ANSWERS, body, { pathParams: { id: setId, examId } }),
  submit: (setId: string, examId: string, body: MockAnswersBody) =>
    post<MockExam>(MOCK_EXAM_API.SUBMIT, body, { pathParams: { id: setId, examId } }),
};
