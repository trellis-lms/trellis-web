import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  VIDEO_PRACTICE_PATHS,
  type WireLatestPractice,
  type WirePracticeHistoryPage,
} from "@/entities/learning/videoStudy/practice/videoPractice.api";
import type { WirePracticeEntry } from "@/entities/learning/videoStudy/practice/videoPractice.mappers";
import {
  VIDEO_PRACTICE_ANSWERS_PATH,
  type PracticeAnswerBody,
  type PracticeAnswerResponse,
} from "@/entities/learning/videoStudy/videoStudy.api";
import { sampleGrading } from "@/entities/learning/videoPractice/videoPractice.sample";
import type { TypedAnswer } from "@/entities/learning/videoPractice/videoPractice.types";
import {
  PRACTICE_EXERCISE_KINDS,
  PRACTICE_OUTCOMES,
  PRACTICE_SELF_RATINGS,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const DEFAULT_FIRST = 20;
const MAX_FIRST = 100;
const SELF_RATING_SCORES = {
  [PRACTICE_SELF_RATINGS.HARD]: 30,
  [PRACTICE_SELF_RATINGS.OK]: 70,
  [PRACTICE_SELF_RATINGS.GOOD]: 100,
} as const;
const SELF_RATING_OUTCOMES = {
  [PRACTICE_SELF_RATINGS.HARD]: PRACTICE_OUTCOMES.MISSED,
  [PRACTICE_SELF_RATINGS.OK]: PRACTICE_OUTCOMES.SHAKY,
  [PRACTICE_SELF_RATINGS.GOOD]: PRACTICE_OUTCOMES.FINE,
} as const;
const KINDS: readonly string[] = Object.values(PRACTICE_EXERCISE_KINDS);

/** One learner's answers of this page load, oldest first, keyed by the signed-in user id. */
type Practice = {
  answers: WirePracticeEntry[];
  /** First answer per `Idempotency-Key`, replayed on a retry like the backend does. */
  keys: Map<string, PracticeAnswerResponse>;
  nextId: number;
};
const practices = new Map<string, Practice>();

function practiceOf(userId: string): Practice {
  const existing = practices.get(userId);
  if (existing) return existing;
  const created: Practice = { answers: [], keys: new Map(), nextId: 1 };
  practices.set(userId, created);
  return created;
}

const encodeCursor = (offset: number) => btoa(String(offset));
function decodeCursor(cursor: string | null): number {
  if (!cursor) return 0;
  const offset = Number.parseInt(atob(cursor), 10);
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
}

function firstParam(query: URLSearchParams): number {
  const value = Number.parseInt(query.get(CURSOR_QUERY.FIRST) ?? "", 10);
  return Number.isInteger(value) && value > 0 ? Math.min(value, MAX_FIRST) : DEFAULT_FIRST;
}

function isAnswerBody(value: unknown): value is PracticeAnswerBody {
  if (typeof value !== "object" || value === null) return false;
  const body = value as Partial<PracticeAnswerBody>;
  return (
    typeof body.videoId === "string" &&
    YOUTUBE_VIDEO_ID_PATTERN.test(body.videoId) &&
    typeof body.kind === "string" &&
    KINDS.includes(body.kind) &&
    typeof body.segmentStartMs === "number" &&
    typeof body.segmentEndMs === "number" &&
    body.segmentEndMs > body.segmentStartMs &&
    Boolean(body.selfRating ?? body.typed?.trim() ?? body.blanks?.some((blank) => blank.typed.trim()))
  );
}

function gradingOf(body: PracticeAnswerBody): PracticeAnswerResponse["grading"] {
  if (body.selfRating) {
    return {
      score: SELF_RATING_SCORES[body.selfRating],
      correctCount: body.selfRating === PRACTICE_SELF_RATINGS.HARD ? 0 : 1,
      totalCount: 1,
      outcome: SELF_RATING_OUTCOMES[body.selfRating],
      blanks: [],
    };
  }
  const typed: TypedAnswer = body.blanks
    ? { kind: "cloze", blanks: body.blanks }
    : { kind: "dictation", typed: body.typed ?? "" };
  return sampleGrading(typed);
}

const newestFirst = (answers: readonly WirePracticeEntry[]) => answers.toReversed();

export const videoPracticeRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: VIDEO_PRACTICE_ANSWERS_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isAnswerBody(body)) {
        return problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, "Invalid practice answer");
      }
      const practice = practiceOf(auth.user.id);
      const key = request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY);
      const replay = key ? practice.keys.get(key) : undefined;
      if (replay) return json(replay, HTTP_STATUS.CREATED);

      const grading = gradingOf(body);
      const recorded: PracticeAnswerResponse = {
        id: String(practice.nextId++),
        answeredAt: new Date().toISOString(),
        // Mocked, sentence cards live in the sample store, which the player fills itself.
        outcome: grading.outcome,
        grading,
      };
      practice.answers.push({
        id: recorded.id,
        videoId: body.videoId,
        transcriptId: body.transcriptId,
        language: body.language,
        kind: body.kind,
        segmentStartMs: body.segmentStartMs,
        segmentEndMs: body.segmentEndMs,
        sentence: body.sentence ?? "",
        answers: body.selfRating
          ? [body.selfRating]
          : (body.blanks?.map((blank) => blank.typed) ?? [body.typed ?? ""]),
        correctCount: grading.correctCount,
        totalCount: grading.totalCount,
        score: grading.score,
        answeredAt: recorded.answeredAt,
      });
      if (key) practice.keys.set(key, recorded);
      return json(recorded, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_PRACTICE_PATHS.HISTORY,
    handler: ({ request, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const videoId = query.get("videoId");
      const kind = query.get("kind");
      const matching = newestFirst(practiceOf(auth.user.id).answers).filter(
        (entry) => (!videoId || entry.videoId === videoId) && (!kind || entry.kind === kind),
      );
      const offset = decodeCursor(query.get(CURSOR_QUERY.AFTER));
      const first = firstParam(query);
      const hasNext = offset + first < matching.length;
      const page: WirePracticeHistoryPage = {
        items: matching.slice(offset, offset + first),
        hasNext,
        ...(hasNext ? { nextCursor: encodeCursor(offset + first) } : {}),
      };
      return json(page);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_PRACTICE_PATHS.LATEST,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const newest = new Map<string, WirePracticeEntry>();
      for (const entry of newestFirst(practiceOf(auth.user.id).answers)) {
        const slot = `${entry.kind}:${entry.segmentStartMs}`;
        if (entry.videoId === params.videoId && !newest.has(slot)) newest.set(slot, entry);
      }
      const latest: WireLatestPractice = {
        items: [...newest.values()].toSorted(
          (left, right) => left.kind.localeCompare(right.kind) || left.segmentStartMs - right.segmentStartMs,
        ),
      };
      return json(latest);
    },
  },
];
