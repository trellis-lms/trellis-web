import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { SELF_STUDY_API } from "./selfStudy.constants";
import type {
  PracticeCheck,
  PracticeCheckBody,
  PracticeProgress,
  PracticeRun,
  PracticeRunBody,
  PracticeSetBody,
  PracticeSetPage,
  PracticeSetView,
  PracticeSummary,
} from "./selfStudy.types";

export type PracticeSetListQuery = { first: number; after?: string; q?: string };

/** The signed-in student's own practice sets. Anyone else's set answers 404. */
export const selfStudyApi = {
  list: (query: PracticeSetListQuery, signal?: AbortSignal) =>
    get<PracticeSetPage>(SELF_STUDY_API.SETS, { params: query, signal }),
  summary: (signal?: AbortSignal) => get<PracticeSummary>(SELF_STUDY_API.SUMMARY, { signal }),
  set: (id: string, signal?: AbortSignal) =>
    get<PracticeSetView>(SELF_STUDY_API.SET, { pathParams: { id }, signal }),
  progress: (id: string, signal?: AbortSignal) =>
    get<PracticeProgress>(SELF_STUDY_API.PROGRESS, { pathParams: { id }, signal }),
  create: (body: PracticeSetBody, idempotencyKey: string) =>
    post<PracticeSetView>(SELF_STUDY_API.SETS, body, {
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: idempotencyKey },
    }),
  /** `version` is the one the editor read; a set saved since then answers 412. */
  update: (id: string, body: PracticeSetBody, version: number) =>
    put<PracticeSetView>(SELF_STUDY_API.SET, body, {
      pathParams: { id },
      headers: { [HTTP_HEADERS.IF_MATCH]: `"${version}"` },
    }),
  remove: (id: string) => del<undefined>(SELF_STUDY_API.SET, { pathParams: { id } }),
  /** The body's client id makes a resend of the same run be stored once. */
  recordRun: (id: string, body: PracticeRunBody, signal?: AbortSignal) =>
    post<PracticeRun>(SELF_STUDY_API.RUNS, body, { pathParams: { id }, signal }),
  /** How one answer would be marked; nothing is stored. Choice ids are the options' places, from "1". */
  check: (id: string, questionId: string, body: PracticeCheckBody, signal?: AbortSignal) =>
    post<PracticeCheck>(SELF_STUDY_API.CHECK, body, { pathParams: { id, questionId }, signal }),
};
