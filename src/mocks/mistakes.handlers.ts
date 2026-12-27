import { MISTAKE_API, MISTAKE_PRACTICE_SIZE } from "@/entities/learning/mistakes/mistakes.constants";
import type { components } from "@/shared/api/generated/openapi";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { MISTAKE_SEED } from "./mistakes.seed";
import { json, problem, type MockContext, type MockRoute } from "./router";

type Wire = components["schemas"]["MistakeView"];

/** Answers given in this page, over the sample entries. */
let entries: readonly Wire[] = MISTAKE_SEED;

const signedIn = (handler: (context: MockContext) => Response | Promise<Response>) => {
  return (context: MockContext) => {
    const auth = guard(context.request, context.path);
    return "error" in auth ? auth.error : handler(context);
  };
};

function matching(query: URLSearchParams): Wire[] {
  const source = query.get("source");
  const origin = query.get("origin");
  const search = query.get("q")?.toLowerCase() ?? "";
  return entries
    .filter(
      (entry) =>
        (!source || entry.source === source) &&
        (!origin || entry.origins.some((item) => item.key === origin)) &&
        [entry.question?.prompt, entry.sentence?.text, ...entry.origins.map((item) => item.title)]
          .join(" ")
          .toLowerCase()
          .includes(search),
    )
    .toSorted((a, b) =>
      query.get("sort") === "MOST_MISSED" && a.misses !== b.misses
        ? b.misses - a.misses
        : b.lastMissedAt.localeCompare(a.lastMissedAt) || b.id.localeCompare(a.id),
    );
}

const list = ({ query }: MockContext) => {
  const found = matching(query);
  const state = query.get("state");
  const shown = found.filter((entry) => !state || entry.state === state);
  const page = Math.max(Number(query.get("page") ?? 0), 0);
  const size = Number(query.get("size") ?? MISTAKE_PRACTICE_SIZE);
  const open = found.filter((entry) => entry.state === "OPEN").length;
  return json({
    items: shown.slice(page * size, (page + 1) * size),
    page,
    size,
    total: shown.length,
    open,
    fixed: found.length - open,
  });
};

const summary = () => {
  const sources = (["EXAM", "VIDEO", "OWN_SET"] as const).map((source) => {
    const own = entries.filter((entry) => entry.source === source);
    const open = own.filter((entry) => entry.state === "OPEN").length;
    return { source, open, fixed: own.length - open };
  });
  return json({
    sources,
    kinds: entries.map((entry) => ({ kind: entry.kind, misses: entry.misses })),
    recentlyFixed: entries.filter((entry) => entry.state === "FIXED"),
    hiddenExams: 1,
    resultOnly: 0,
  });
};

const origins = ({ query }: MockContext) => {
  const found = matching(query).flatMap((entry) => entry.origins);
  const items = [...new Map(found.map((origin) => [origin.key, origin])).values()];
  return json({ items, page: 0, size: items.length, total: items.length });
};

const practice = ({ query }: MockContext) => {
  const entry = query.get("entry");
  return json(
    entry
      ? entries.filter((item) => item.id === entry)
      : matching(query)
          .filter((item) => item.state === "OPEN")
          .slice(0, MISTAKE_PRACTICE_SIZE),
  );
};

const retry = async ({ params, request, path }: MockContext) => {
  const body = (await request.json()) as components["schemas"]["RetryMistakeRequest"];
  const found = entries.find((entry) => entry.id === params.id && entry.source === "EXAM");
  if (!found?.question)
    return problem(path, HTTP_STATUS.NOT_FOUND, "MISTAKE_NOT_FOUND", "Mistake not found.");
  const right = found.question.options.filter((option) => option.correct).map((option) => option.id);
  const chosen = body.optionIds ?? [];
  const correct = chosen.length === right.length && right.every((id) => chosen.includes(id));
  const next: Wire = correct
    ? { ...found, state: "FIXED", fixedAt: new Date().toISOString() }
    : { ...found, misses: found.misses + 1 };
  entries = entries.map((entry) => (entry.id === next.id ? next : entry));
  return json({ correct, entry: next });
};

export const mistakeRoutes: MockRoute[] = [
  { method: HTTP_METHODS.GET, pattern: MISTAKE_API.SUMMARY, handler: signedIn(summary) },
  { method: HTTP_METHODS.GET, pattern: MISTAKE_API.ORIGINS, handler: signedIn(origins) },
  { method: HTTP_METHODS.GET, pattern: MISTAKE_API.PRACTICE, handler: signedIn(practice) },
  { method: HTTP_METHODS.GET, pattern: MISTAKE_API.LIST, handler: signedIn(list) },
  { method: HTTP_METHODS.POST, pattern: MISTAKE_API.RETRIES, handler: signedIn(retry) },
];
