import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { QUESTION_BANK_API as API } from "./questionBank.constants";
import type {
  BankContent,
  BankView,
  ExamPage,
  ExamRequest,
  ExamRevisionItem,
  ExamView,
  QuestionListParams,
  QuestionPage,
  QuestionRequest,
  QuestionRevisionItem,
  QuestionView,
} from "./questionBank.types";

/** A bank's version and a question's or exam's revision are their strong ETags. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });
const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

export const questionBankApi = {
  banks: (signal?: AbortSignal) => get<BankView[]>(API.BANKS, { signal }),
  createBank: (content: BankContent) => post<BankView>(API.BANKS, content),
  renameBank: (id: string, version: number, content: BankContent) =>
    put<BankView>(API.BANK, content, { pathParams: { id }, headers: ifMatch(version) }),
  archiveBank: (id: string, version: number) =>
    post<BankView>(API.BANK_ARCHIVE, undefined, { pathParams: { id }, headers: ifMatch(version) }),

  questions: (params: QuestionListParams, after: string | undefined, signal?: AbortSignal) =>
    get<QuestionPage>(API.QUESTIONS, { params: { ...params, after }, signal }),
  question: (id: string, signal?: AbortSignal) =>
    get<QuestionView>(API.QUESTION, { pathParams: { id }, signal }),
  questionRevisions: (id: string, signal?: AbortSignal) =>
    get<QuestionRevisionItem[]>(API.QUESTION_REVISIONS, { pathParams: { id }, signal }),
  createQuestion: (question: QuestionRequest, key: string) =>
    post<QuestionView>(API.QUESTIONS, question, { headers: idempotency(key) }),
  updateQuestion: (id: string, revision: number, question: QuestionRequest) =>
    put<QuestionView>(API.QUESTION, question, { pathParams: { id }, headers: ifMatch(revision) }),

  exams: (first: number, after: string | undefined, signal?: AbortSignal) =>
    get<ExamPage>(API.EXAMS, { params: { first, after }, signal }),
  exam: (id: string, revision: number | undefined, signal?: AbortSignal) =>
    revision === undefined
      ? get<ExamView>(API.EXAM, { pathParams: { id }, signal })
      : get<ExamView>(API.EXAM_REVISION, { pathParams: { id, number: revision }, signal }),
  examRevisions: (id: string, signal?: AbortSignal) =>
    get<ExamRevisionItem[]>(API.EXAM_REVISIONS, { pathParams: { id }, signal }),
  createExam: (exam: ExamRequest, key: string) =>
    post<ExamView>(API.EXAMS, exam, { headers: idempotency(key) }),
  saveExam: (id: string, revision: number, exam: ExamRequest) =>
    put<ExamView>(API.EXAM_CONTENT, exam, { pathParams: { id }, headers: ifMatch(revision) }),
  copyQuestions: (
    targetId: string,
    revision: number,
    body: { sourceQuestionSetId: string; questionRevisionIds: string[] },
  ) => post<ExamView>(API.EXAM_COPIES, body, { pathParams: { id: targetId }, headers: ifMatch(revision) }),
};
