import { learnerMemberId } from "@/entities/learning/preview/learnerPreview.constants";
import { INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { REVIEW_PATHS, type WireReviewProgress } from "@/entities/learning/review/review.api";
import { streakDays } from "@/entities/learning/review/review.selectors";
import type { ReviewStore } from "@/entities/learning/review/review.types";
import {
  PRACTICE_RUN_MODES,
  QUESTION_STATES,
  SELF_STUDY_API,
  SELF_STUDY_ERRORS,
  SELF_STUDY_ID_PREFIX,
  SELF_STUDY_LIMITS,
} from "@/entities/learning/selfStudy/selfStudy.constants";
import { recordSelfStudyRun } from "@/entities/learning/selfStudy/selfStudy.preview";
import { identifyContents } from "@/entities/learning/selfStudy/selfStudy.questions";
import type {
  PracticeCheck,
  PracticeCheckBody,
  PracticeProgress,
  PracticeRunBody,
  PracticeSetBody,
  PracticeSetListItem,
  PracticeSetPage,
  PracticeSetView,
  PracticeSummary,
  SelfStudySet,
} from "@/entities/learning/selfStudy/selfStudy.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { randomId } from "@/shared/lib/id";
import { viewerTimeZone } from "@/shared/lib/timeZone";
import { guard } from "./guard";
import { practiceStore, type PracticeSampleStore } from "./practiceSets.store";
import { json, noContent, problem, type MockContext, type MockRoute } from "./router";

const SEARCH_PARAM = "q";
const DEFAULT_FIRST = 20;
const MAX_FIRST = 100;
const QUESTION_ID_PREFIX = "question-";
const SAMPLE_POINTS = 10;

/** `Idempotency-Key` per learner -> the set the first create made. */
const createdSets = new Map<string, string>();

type Caller = { learnerId: string; store: PracticeSampleStore };
type Handler = (context: MockContext, caller: Caller) => Response | Promise<Response>;

const asLearner = (handler: Handler) => (context: MockContext) => {
  const auth = guard(context.request, context.path);
  if ("error" in auth) return auth.error;
  const store = practiceStore();
  if (!store)
    return problem(context.path, HTTP_STATUS.SERVICE_UNAVAILABLE, "SERVICE_UNAVAILABLE", "No sample store.");
  return handler(context, { learnerId: learnerMemberId(auth.user.id), store });
};

const notFound = (path: string) =>
  problem(path, HTTP_STATUS.NOT_FOUND, SELF_STUDY_ERRORS.NOT_FOUND, "Practice set not found.");

const invalid = (path: string) =>
  problem(
    path,
    HTTP_STATUS.BAD_REQUEST,
    SELF_STUDY_ERRORS.VALIDATION_FAILED,
    "The practice set is not valid.",
    PROBLEM_TYPES.VALIDATION,
  );

const setsOf = ({ store, learnerId }: Caller) =>
  store.getModel().selfStudySets.filter((set) => set.learnerId === learnerId);

const findSet = (context: MockContext, caller: Caller) =>
  setsOf(caller).find((set) => set.id === context.params.id);

/** A set's runs, oldest first. Stored newest first, so runs of one instant keep their order. */
const runsOf = ({ store, learnerId }: Caller, setId: string) =>
  store
    .getModel()
    .selfStudyRuns.filter((run) => run.setId === setId && run.learnerId === learnerId)
    .toReversed()
    .toSorted((a, b) => a.at.localeCompare(b.at));

function progressOf(caller: Caller, set: SelfStudySet): PracticeProgress {
  const runs = runsOf(caller, set.id);
  const races = runs.flatMap((run) => (run.score === null ? [] : [run.score]));
  const latest = new Map<string, boolean>();
  const misses = new Map<string, number>();
  for (const outcome of runs.flatMap((run) => run.outcomes)) {
    latest.set(outcome.questionId, outcome.isKnown);
    if (!outcome.isKnown) misses.set(outcome.questionId, (misses.get(outcome.questionId) ?? 0) + 1);
  }
  const last = races.at(-1);
  const before = races.at(-2);
  return {
    best: races.length ? Math.max(...races) : undefined,
    lastChange: last !== undefined && before !== undefined ? last - before : undefined,
    mastered: set.questions.filter(({ id }) => latest.get(id) === true).length,
    total: set.questions.length,
    questions: set.questions.map(({ id }) => {
      const known = latest.get(id);
      return {
        id,
        state:
          known === undefined ? QUESTION_STATES.NEW : known ? QUESTION_STATES.KNOWN : QUESTION_STATES.MISSED,
      };
    }),
    weak: set.questions
      .filter(({ id }) => latest.get(id) === false)
      .map(({ id }) => ({ id, misses: misses.get(id) ?? 0 }))
      .toSorted((a, b) => b.misses - a.misses),
  };
}

function toListItem(caller: Caller, set: SelfStudySet): PracticeSetListItem {
  const progress = progressOf(caller, set);
  return {
    id: set.id,
    title: set.title,
    subject: set.subject,
    questionCount: progress.total,
    mastered: progress.mastered,
    updatedAt: set.updatedAt,
    lastPractisedAt: runsOf(caller, set.id).at(-1)?.at,
    bestScore: progress.best,
  };
}

function toView(caller: Caller, set: SelfStudySet): PracticeSetView {
  const { learnerId: _learnerId, ...view } = set;
  const item = toListItem(caller, set);
  return { ...view, lastPractisedAt: item.lastPractisedAt, bestScore: item.bestScore };
}

const activityOf = (item: PracticeSetListItem) =>
  item.lastPractisedAt && item.lastPractisedAt > item.updatedAt ? item.lastPractisedAt : item.updatedAt;

const encodeCursor = (offset: number) => btoa(String(offset));
function decodeCursor(cursor: string | null): number {
  if (!cursor) return 0;
  const offset = Number.parseInt(atob(cursor), 10);
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
}

const list: Handler = ({ query }, caller) => {
  const asked = Number.parseInt(query.get(CURSOR_QUERY.FIRST) ?? "", 10);
  const first = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_FIRST) : DEFAULT_FIRST;
  const needle = query.get(SEARCH_PARAM)?.trim().toLowerCase() ?? "";
  const items = setsOf(caller)
    .filter((set) => `${set.title} ${set.subject}`.toLowerCase().includes(needle))
    .map((set) => toListItem(caller, set))
    .toSorted((a, b) => activityOf(b).localeCompare(activityOf(a)) || b.id.localeCompare(a.id));
  const start = decodeCursor(query.get(CURSOR_QUERY.AFTER));
  const hasNext = start + first < items.length;
  return json({
    items: items.slice(start, start + first),
    hasNext,
    nextCursor: hasNext ? encodeCursor(start + first) : undefined,
  } satisfies PracticeSetPage);
};

const summary: Handler = (_context, caller) => {
  const items = setsOf(caller).map((set) => toListItem(caller, set));
  return json({
    sets: items.length,
    mastered: items.reduce((sum, item) => sum + item.mastered, 0),
    total: items.reduce((sum, item) => sum + item.questionCount, 0),
  } satisfies PracticeSummary);
};

async function readBody(request: Request): Promise<PracticeSetBody | undefined> {
  const body = (await request.json()) as Partial<PracticeSetBody>;
  const title = body.title?.trim() ?? "";
  const subject = body.subject?.trim() ?? "";
  const text = body.text ?? "";
  const questions = body.questions ?? [];
  const isValid =
    title.length > 0 &&
    title.length <= SELF_STUDY_LIMITS.TITLE &&
    subject.length <= SELF_STUDY_LIMITS.SUBJECT &&
    text.length > 0 &&
    text.length <= SELF_STUDY_LIMITS.TEXT &&
    questions.length <= SELF_STUDY_LIMITS.QUESTIONS;
  return isValid ? { title, subject, text, questions } : undefined;
}

const identify = (body: PracticeSetBody, previous: SelfStudySet["questions"]) =>
  identifyContents(
    body.questions.map((question) => question.content),
    previous,
    () => randomId(QUESTION_ID_PREFIX),
  );

const create: Handler = async (context, caller) => {
  const body = await readBody(context.request);
  if (!body) return invalid(context.path);
  const key = context.request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY);
  const replayKey = key ? `${caller.learnerId}/${key}` : undefined;
  const replayed = setsOf(caller).find((set) => set.id === createdSets.get(replayKey ?? ""));
  if (replayed) return json(toView(caller, replayed), HTTP_STATUS.CREATED);
  const now = caller.store.getNow();
  const set: SelfStudySet = {
    id: randomId(`${SELF_STUDY_ID_PREFIX}-`),
    learnerId: caller.learnerId,
    title: body.title,
    subject: body.subject ?? "",
    text: body.text,
    questions: identify(body, []),
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  const model = caller.store.getModel();
  caller.store.commit({ ...model, selfStudySets: [set, ...model.selfStudySets] });
  if (replayKey) createdSets.set(replayKey, set.id);
  return json(toView(caller, set), HTTP_STATUS.CREATED);
};

const read: Handler = (context, caller) => {
  const set = findSet(context, caller);
  return set ? json(toView(caller, set)) : notFound(context.path);
};

const update: Handler = async (context, caller) => {
  const body = await readBody(context.request);
  const set = findSet(context, caller);
  if (!set) return notFound(context.path);
  if (context.request.headers.get(HTTP_HEADERS.IF_MATCH) !== `"${set.version}"`)
    return problem(
      context.path,
      HTTP_STATUS.PRECONDITION_FAILED,
      SELF_STUDY_ERRORS.VERSION_MISMATCH,
      "It was changed by someone else.",
    );
  if (!body) return invalid(context.path);
  const next: SelfStudySet = {
    ...set,
    title: body.title,
    subject: body.subject ?? "",
    text: body.text,
    questions: identify(body, set.questions),
    version: set.version + 1,
    updatedAt: caller.store.getNow(),
  };
  const model = caller.store.getModel();
  caller.store.commit({
    ...model,
    selfStudySets: model.selfStudySets.map((item) => (item.id === set.id ? next : item)),
  });
  return json(toView(caller, next));
};

const remove: Handler = (context, caller) => {
  const set = findSet(context, caller);
  if (!set) return notFound(context.path);
  const model = caller.store.getModel();
  caller.store.commit({
    ...model,
    selfStudySets: model.selfStudySets.filter((item) => item.id !== set.id),
    selfStudyRuns: model.selfStudyRuns.filter((run) => run.setId !== set.id),
  });
  return noContent();
};

const recordRun: Handler = async (context, caller) => {
  const body = (await context.request.json()) as PracticeRunBody;
  const set = findSet(context, caller);
  if (!set) return notFound(context.path);
  // The server marks and scores a run; the sample counts every answer as right.
  const answers = body.answers ?? [];
  // A question answered several times, as a race does by statement, is one turn.
  const outcomes = [
    ...new Map(
      answers.map(({ questionId, isKnown }) => [questionId, { questionId, isKnown: isKnown ?? true }]),
    ).values(),
  ];
  const score = body.mode === PRACTICE_RUN_MODES.RACE ? answers.length * SAMPLE_POINTS : null;
  // The sample's class clock stands still, so the run is dated by it rather than by `practisedAt`.
  const result = recordSelfStudyRun(
    caller.store.getModel(),
    { clientRunId: body.clientRunId, setId: set.id, score, outcomes },
    caller.learnerId,
    caller.store.getNow(),
  );
  if (!result.ok)
    return result.error === INSTRUCTOR_ERRORS.CONFLICT
      ? problem(context.path, HTTP_STATUS.CONFLICT, SELF_STUDY_ERRORS.RUN_CONFLICT, "Run id already used.")
      : invalid(context.path);
  caller.store.commit(result.model);
  return json({
    clientRunId: body.clientRunId,
    practiceSetId: set.id,
    score: score ?? undefined,
    outcomes,
    practisedAt: caller.store.getNow(),
  });
};

/** Marking is the server's, so the sample takes whatever was chosen as the right answer. */
const check: Handler = async (context, caller) => {
  const body = (await context.request.json()) as PracticeCheckBody;
  if (!findSet(context, caller)) return notFound(context.path);
  return json({ mark: "CORRECT", correctChoiceIds: body.choiceIds ?? [] } satisfies PracticeCheck);
};

const progress: Handler = (context, caller) => {
  const set = findSet(context, caller);
  return set ? json(progressOf(caller, set)) : notFound(context.path);
};

/** The study streak the practice screens show; the rest of the mocked review reads the store itself. */
const reviewProgress: Handler = (_context, { store, learnerId }) => {
  const model = store.getModel() as unknown as ReviewStore;
  const streak = streakDays(model, learnerId, store.getNow(), viewerTimeZone());
  return json({ streak, studiedToday: streak > 0, minutesToday: 0 } satisfies WireReviewProgress);
};

export const practiceSetRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: SELF_STUDY_API.SETS, handler: asLearner(list) },
  { method: HTTP_METHODS.POST, pattern: SELF_STUDY_API.SETS, handler: asLearner(create) },
  // Before the set route, which would otherwise read "summary" as an id.
  { method: HTTP_METHODS.GET, pattern: SELF_STUDY_API.SUMMARY, handler: asLearner(summary) },
  { method: HTTP_METHODS.GET, pattern: SELF_STUDY_API.SET, handler: asLearner(read) },
  { method: HTTP_METHODS.PUT, pattern: SELF_STUDY_API.SET, handler: asLearner(update) },
  { method: HTTP_METHODS.DELETE, pattern: SELF_STUDY_API.SET, handler: asLearner(remove) },
  { method: HTTP_METHODS.POST, pattern: SELF_STUDY_API.RUNS, handler: asLearner(recordRun) },
  { method: HTTP_METHODS.POST, pattern: SELF_STUDY_API.CHECK, handler: asLearner(check) },
  { method: HTTP_METHODS.GET, pattern: SELF_STUDY_API.PROGRESS, handler: asLearner(progress) },
  { method: HTTP_METHODS.GET, pattern: REVIEW_PATHS.PROGRESS, handler: asLearner(reviewProgress) },
];
