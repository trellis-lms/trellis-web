import { get, post } from "@/shared/api/http";
import { withoutNulls } from "@/shared/lib/withoutNulls";
import { PAPERS_API as API } from "./examPapers.constants";
import type { GradeHistory, GradeRequest, TeacherPaper } from "./examPapers.types";

export const examPapersApi = {
  paper: (attemptId: string, signal?: AbortSignal) =>
    get<TeacherPaper>(API.PAPER, { pathParams: { attemptId }, signal }).then(withoutNulls),
  history: (attemptId: string, signal?: AbortSignal) =>
    get<GradeHistory>(API.GRADES, { pathParams: { attemptId }, signal }).then(withoutNulls),
  grade: (attemptId: string, body: GradeRequest) =>
    post<TeacherPaper>(API.GRADES, body, { pathParams: { attemptId } }).then(withoutNulls),
  /** Lets a running timed paper move once to another device or sign-in. */
  recoverDevice: (attemptId: string, reason: string) =>
    post<undefined>(API.DEVICE_RECOVERY, { reason }, { pathParams: { attemptId } }),
};
