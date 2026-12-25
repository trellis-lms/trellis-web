import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { ROUNDS_API as API } from "./examRounds.constants";
import type {
  AssignmentCounts,
  AssignmentGroup,
  AssignmentPage,
  MyResultCounts,
  MyResultPage,
  ExamAssignment,
  ReleaseChoice,
  RoundListParams,
  RoundPage,
  RoundParticipantCounts,
  RoundParticipantPage,
  RoundParticipantParams,
  RoundParticipants,
  RoundSettingsRequest,
  RoundView,
  Seat,
} from "./examRounds.types";

/** A round's version is its strong ETag. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });
const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

/** The commands take lists; a screen changes one seat at a time. */
const only = ({ studentId, guestId }: Seat) =>
  guestId ? { guestIds: [guestId] } : { studentIds: studentId ? [studentId] : [] };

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

  participants: (
    id: string,
    params: RoundParticipantParams,
    first: number,
    after: string | undefined,
    signal?: AbortSignal,
  ) =>
    get<RoundParticipantPage>(API.PARTICIPANTS, {
      pathParams: { id },
      params: { ...params, first, after },
      signal,
    }),
  participantCounts: (id: string, signal?: AbortSignal) =>
    get<RoundParticipantCounts>(API.PARTICIPANT_COUNTS, { pathParams: { id }, signal }),
  restrict: (id: string, seat: Seat, reason: string) =>
    post<RoundParticipants>(API.RESTRICT, { ...only(seat), reason }, { pathParams: { id } }),
  restore: (id: string, seat: Seat, reason: string) =>
    post<RoundParticipants>(API.RESTORE, { ...only(seat), reason }, { pathParams: { id } }),
  invalidate: (id: string, seat: Seat, reason: string) =>
    post<RoundParticipants>(API.INVALIDATE, { ...only(seat), reason }, { pathParams: { id } }),
  release: (id: string, papers: readonly ReleaseChoice[]) =>
    post<RoundParticipants>(API.RELEASES, { papers }, { pathParams: { id } }),
  removeGuestDetails: (id: string, guestId: string) =>
    del<RoundParticipants>(API.GUEST_DETAILS, { pathParams: { id, guestId } }),
  alias: (id: string, { studentId, guestId }: Seat, alias: string, reason: string) =>
    guestId
      ? put<RoundParticipants>(API.GUEST_ALIAS, { alias, reason }, { pathParams: { id, guestId } })
      : put<RoundParticipants>(
          API.ALIAS,
          { alias, reason },
          { pathParams: studentId ? { id, studentId } : { id } },
        ),
  /** Goes to everyone who can still do the round; the server knows who that is. */
  remind: (id: string, text: string, key: string) =>
    post<unknown>(API.REMINDERS, { text }, { pathParams: { id }, headers: idempotency(key) }),

  myAssignments: (group: AssignmentGroup, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<AssignmentPage>(API.MY_ASSIGNMENTS, { params: { group, first, after }, signal }),
  myAssignmentCounts: (signal?: AbortSignal) => get<AssignmentCounts>(API.MY_ASSIGNMENT_COUNTS, { signal }),
  myResults: (first: number, after: string | undefined, signal?: AbortSignal) =>
    get<MyResultPage>(API.MY_RESULTS, { params: { first, after }, signal }),
  myResultCounts: (signal?: AbortSignal) => get<MyResultCounts>(API.MY_RESULT_COUNTS, { signal }),
  myAssignment: (roundId: string, signal?: AbortSignal) =>
    get<ExamAssignment>(API.MY_ASSIGNMENT, { pathParams: { roundId }, signal }),
};
