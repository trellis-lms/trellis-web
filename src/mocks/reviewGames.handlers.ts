import { REVIEW_GAME_API } from "@/entities/learning/reviewGames/reviewGames.constants";
import type { components } from "@/shared/api/generated/openapi";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { REVIEW_GAME_KEY, REVIEW_GAME_SEED } from "./reviewGames.seed";
import { json, problem, type MockContext, type MockRoute } from "./router";

type Schemas = components["schemas"];
/** Marking is the server's, so the sample counts every answer of a run as right. */
const SAMPLE_POINTS = 10;

/** Best scores of the games played in this page. */
const best = new Map<string, number>();

const signedIn = (handler: (context: MockContext) => Response | Promise<Response>) => {
  return (context: MockContext) => {
    const auth = guard(context.request, context.path);
    return "error" in auth ? auth.error : handler(context);
  };
};

const withBest = (game: components["schemas"]["ReviewGameView"]) => ({
  ...game,
  bestScore: best.get(game.roundId),
});

const notFound = (path: string) =>
  problem(path, HTTP_STATUS.NOT_FOUND, "REVIEW_GAME_NOT_FOUND", "Review game not found.");

const list = ({ query }: MockContext) => {
  const search = query.get("q")?.toLowerCase() ?? "";
  const found = REVIEW_GAME_SEED.filter((deck) => deck.game.name.toLowerCase().includes(search));
  const page = Math.max(Number(query.get("page") ?? 0), 0);
  const size = Number(query.get("size"));
  return json({
    items: found.slice(page * size, (page + 1) * size).map((deck) => withBest(deck.game)),
    page,
    size,
    total: found.length,
  });
};

const read = ({ params, path }: MockContext) => {
  const deck = REVIEW_GAME_SEED.find((item) => item.game.roundId === params.roundId);
  return deck ? json({ game: withBest(deck.game), questions: deck.questions }) : notFound(path);
};

const check = async ({ params, request, path }: MockContext) => {
  const { statementId, choiceIds, typed } = (await request.json()) as Schemas["ReviewGameCheckRequest"];
  const key = REVIEW_GAME_KEY[params.questionId ?? ""];
  if (!key) return notFound(path);
  const isReveal = !choiceIds && typed === undefined;
  const truth = statementId ? [String(key.choiceIds.includes(statementId))] : key.choiceIds;
  return json({
    mark: isReveal ? "WRONG" : "CORRECT",
    correctChoiceIds: isReveal ? truth : (choiceIds ?? []),
    answer: key.answer,
  } satisfies Schemas["PracticeCheckView"]);
};

const saveRun = async ({ params, request, path }: MockContext) => {
  const { answers } = (await request.json()) as Schemas["SaveReviewGameRunRequest"];
  const roundId = params.roundId ?? "";
  if (!REVIEW_GAME_SEED.some((deck) => deck.game.roundId === roundId)) return notFound(path);
  const score = answers.length * SAMPLE_POINTS;
  const bestScore = Math.max(best.get(roundId) ?? 0, score);
  best.set(roundId, bestScore);
  return json({ score, bestScore } satisfies Schemas["ReviewGameRunView"]);
};

export const reviewGameRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: REVIEW_GAME_API.LIST, handler: signedIn(list) },
  { method: HTTP_METHODS.GET, pattern: REVIEW_GAME_API.DECK, handler: signedIn(read) },
  { method: HTTP_METHODS.POST, pattern: REVIEW_GAME_API.CHECK, handler: signedIn(check) },
  { method: HTTP_METHODS.POST, pattern: REVIEW_GAME_API.RUNS, handler: signedIn(saveRun) },
];
