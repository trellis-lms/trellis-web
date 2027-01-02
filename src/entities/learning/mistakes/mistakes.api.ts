import { get, post } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";
import { MISTAKE_API, MISTAKE_ORIGIN_PAGE_SIZE } from "./mistakes.constants";
import {
  toListParams,
  toMistake,
  toMistakes,
  toOrigin,
  toPage,
  toScopeParams,
  toSummary,
  WIRE_SOURCES,
  type WireMistake,
  type WireMistakePage,
  type WireMistakeSummary,
} from "./mistakes.mappers";
import type { MistakeListQuery, MistakeScope, MistakeSource } from "./mistakes.types";

export type RetryMistakeBody = components["schemas"]["RetryMistakeRequest"];
type WireOriginPage = components["schemas"]["MistakeOriginPageView"];
type WireRetry = components["schemas"]["MistakeRetryView"];

/** The signed-in student's own notebook. */
export const mistakesApi = {
  list: async (query: MistakeListQuery, signal?: AbortSignal) =>
    toPage(await get<WireMistakePage>(MISTAKE_API.LIST, { params: toListParams(query), signal })),
  summary: async (signal?: AbortSignal) =>
    toSummary(await get<WireMistakeSummary>(MISTAKE_API.SUMMARY, { signal })),
  origins: async (source: MistakeSource | "", signal?: AbortSignal) => {
    const page = await get<WireOriginPage>(MISTAKE_API.ORIGINS, {
      params: { source: source ? WIRE_SOURCES[source] : undefined, size: MISTAKE_ORIGIN_PAGE_SIZE },
      signal,
    });
    return page.items.map(toOrigin);
  },
  practice: async (scope: MistakeScope & { entry: string }, signal?: AbortSignal) =>
    toMistakes(
      await get<WireMistake[]>(MISTAKE_API.PRACTICE, {
        params: { ...toScopeParams(scope), entry: scope.entry || undefined },
        signal,
      }),
    ),
  /** The body's client id makes a resend of the same answer count once. */
  retry: async (id: string, body: RetryMistakeBody, signal?: AbortSignal) => {
    const result = await post<WireRetry>(MISTAKE_API.RETRIES, body, { pathParams: { id }, signal });
    return { correct: result.correct, entry: toMistake(result.entry) };
  },
};
