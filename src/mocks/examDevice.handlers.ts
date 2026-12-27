import { PERMISSIONS, type Permission } from "@/entities/auth/auth.constants";
import { EXAM_DEVICES_API } from "@/entities/examDevices/examDevices.constants";
import {
  ATTEMPT_ERROR_CODES,
  ATTEMPT_PATHS,
  ATTEMPTS_API,
} from "@/entities/examAttempts/examAttempts.constants";
import { PAPERS_API } from "@/entities/examPapers/examPapers.constants";
import { ROUND_ERROR_CODES } from "@/entities/examRounds/examRounds.constants";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, noContent, problem, type MockContext, type MockRoute } from "./router";

/**
 * The device rules of a timed exam, as the server answers them. Mocked papers live in the sample
 * store, so nothing here holds one: these ids stand for the three refusals.
 */
export const MOCK_DEVICE_IDS = {
  OPEN_ELSEWHERE: "device-elsewhere",
  HELD_BY_ANOTHER: "device-held",
  UNBOUND: "device-unbound",
} as const;

function refusal({ path }: MockContext, id: string | undefined): Response {
  if (id === MOCK_DEVICE_IDS.OPEN_ELSEWHERE)
    return problem(path, HTTP_STATUS.CONFLICT, ATTEMPT_ERROR_CODES.DEVICE_MISMATCH, "Open elsewhere.");
  if (id === MOCK_DEVICE_IDS.HELD_BY_ANOTHER)
    return problem(path, HTTP_STATUS.CONFLICT, ATTEMPT_ERROR_CODES.DEVICE_IN_USE, "Device in use.");
  return problem(path, HTTP_STATUS.NOT_FOUND, ATTEMPT_ERROR_CODES.NOT_FOUND, "Not found.");
}

const emptyPage =
  (permission: Permission) =>
  ({ request, path }: MockContext) => {
    const session = guard(request, path, permission);
    return "error" in session ? session.error : json({ items: [], hasNext: false });
  };

export const examDeviceRoutes: MockRoute[] = [
  // Sample papers are bound to nothing, so the monitor has nothing to list.
  {
    method: HTTP_METHODS.GET,
    pattern: EXAM_DEVICES_API.LOCKS,
    handler: emptyPage(PERMISSIONS.EXAM_ROUND_MANAGE),
  },
  {
    method: HTTP_METHODS.GET,
    pattern: EXAM_DEVICES_API.EVENTS,
    handler: emptyPage(PERMISSIONS.EXAM_ROUND_MANAGE),
  },
  {
    method: HTTP_METHODS.POST,
    pattern: ATTEMPTS_API.START,
    handler: (context) => refusal(context, context.params.roundId),
  },
  {
    method: HTTP_METHODS.GET,
    pattern: ATTEMPTS_API.MINE + ATTEMPT_PATHS.ATTEMPT,
    handler: (context) => refusal(context, context.params.attemptId),
  },
  {
    method: HTTP_METHODS.POST,
    pattern: PAPERS_API.DEVICE_RECOVERY,
    handler: async ({ request, path, params }) => {
      const session = guard(request, path, PERMISSIONS.EXAM_ROUND_MANAGE);
      if ("error" in session) return session.error;
      const { reason } = (await request.json()) as { reason?: string };
      if (!reason?.trim())
        return problem(path, HTTP_STATUS.BAD_REQUEST, ROUND_ERROR_CODES.REASON_REQUIRED, "Reason required.");
      if (params.attemptId === MOCK_DEVICE_IDS.UNBOUND)
        return problem(path, HTTP_STATUS.CONFLICT, ROUND_ERROR_CODES.ATTEMPT_NOT_BOUND, "Not bound.");
      return noContent();
    },
  },
];
