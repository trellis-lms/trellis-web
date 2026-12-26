import { del, get, post } from "@/shared/api/http";
import type { components, operations } from "@/shared/api/generated/openapi";
import { QUESTION_SET_SHARING_API as API } from "./questionSetSharing.constants";

export type ExamShare = components["schemas"]["QuestionSetShareView"];
export type SharedExam = components["schemas"]["SharedQuestionSetView"];
export type SharedExamPage = components["schemas"]["SharedQuestionSetPageView"];
export type ReadExam = components["schemas"]["QuestionSetReadView"];
export type AccessPath = SharedExam["accessPaths"][number];
export type SharedExamParams = NonNullable<operations["listSharedQuestionSets"]["parameters"]["query"]>;

export const questionSetSharingApi = {
  shares: (id: string, signal?: AbortSignal) => get<ExamShare[]>(API.SHARES, { pathParams: { id }, signal }),
  share: (id: string, email: string) => post<ExamShare>(API.SHARES, { email }, { pathParams: { id } }),
  revoke: (id: string, shareId: string) => del<undefined>(API.SHARE, { pathParams: { id, shareId } }),
  sharedWithMe: (params: SharedExamParams, signal?: AbortSignal) =>
    get<SharedExamPage>(API.SHARED_WITH_ME, { params, signal }),
  read: (id: string, signal?: AbortSignal) => get<ReadExam>(API.READ, { pathParams: { id }, signal }),
};
