import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { ROUNDS_API as API } from "./examRounds.constants";
import type {
  AssignmentList,
  ExamAssignment,
  ReleaseChoice,
  RoundListParams,
  RoundPage,
  RoundParticipants,
  RoundSettingsRequest,
  RoundView,
} from "./examRounds.types";

/** A round's version is its strong ETag. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });
const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

export const examRoundsApi = {
  rounds: (params: RoundListParams, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<RoundPage>(API.ROUNDS, { params: { ...params, first, after }, signal }),
  round: (id: string, signal?: AbortSignal) => get<RoundView>(API.ROUND, { pathParams: { id }, signal }),
  create: (body: { questionSetId: string; draft: boolean; settings: RoundSettingsRequest }, key: string) =>
    post<RoundView>(API.ROUNDS, body, { headers: idempotency(key) }),
  update: (id: string, version: number, body: { settings: RoundSettingsRequest; reason?: string }) =>
    put<RoundView>(API.ROUND, body, { pathParams: { id }, headers: ifMatch(version) }),
  open: (id: string, version: number) =>
    post<RoundView>(API.OPEN, undefined, { pathParams: { id }, headers: ifMatch(version) }),
  close: (id: string, version: number, reason: string, confirmRunning: boolean) =>
    post<RoundView>(API.CLOSE, { reason, confirmRunning }, { pathParams: { id }, headers: ifMatch(version) }),
  cancel: (id: string, version: number, reason: string) =>
    post<RoundView>(API.CANCEL, { reason }, { pathParams: { id }, headers: ifMatch(version) }),
  archive: (id: string, version: number, reason: string) =>
    post<RoundView>(API.ARCHIVE, { reason }, { pathParams: { id }, headers: ifMatch(version) }),

  participants: (id: string, signal?: AbortSignal) =>
    get<RoundParticipants>(API.PARTICIPANTS, { pathParams: { id }, signal }),
  restrict: (id: string, studentIds: string[], reason: string) =>
    post<RoundParticipants>(API.RESTRICT, { studentIds, reason }, { pathParams: { id } }),
  restore: (id: string, studentIds: string[], reason: string) =>
    post<RoundParticipants>(API.RESTORE, { studentIds, reason }, { pathParams: { id } }),
  invalidate: (id: string, studentIds: string[], reason: string) =>
    post<RoundParticipants>(API.INVALIDATE, { studentIds, reason }, { pathParams: { id } }),
  release: (id: string, papers: readonly ReleaseChoice[]) =>
    post<RoundParticipants>(API.RELEASES, { papers }, { pathParams: { id } }),
  alias: (id: string, studentId: string, alias: string, reason: string) =>
    put<RoundParticipants>(API.ALIAS, { alias, reason }, { pathParams: { id, studentId } }),
  remind: (id: string, studentIds: string[], text: string, key: string) =>
    post<unknown>(API.REMINDERS, { studentIds, text }, { pathParams: { id }, headers: idempotency(key) }),

  myAssignments: (signal?: AbortSignal) => get<AssignmentList>(API.MY_ASSIGNMENTS, { signal }),
  myAssignment: (roundId: string, signal?: AbortSignal) =>
    get<ExamAssignment>(API.MY_ASSIGNMENT, { pathParams: { roundId }, signal }),
};
