import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  CAPTION_API,
  CAPTION_CONFLICT_CODE,
  CAPTION_KEY_MAX_LENGTH,
  CAPTION_KEY_MIN_LENGTH,
  CAPTION_KEY_VISIBLE_CHARS,
  CAPTION_PROVIDER_CODES,
  CAPTION_SOURCE_CODES,
} from "@/entities/adminCaptionSources/captionSources.constants";
import { toCaptionSourcesModel, toSourceId } from "@/entities/adminCaptionSources/captionSources.mappers";
import { captionChanges } from "@/entities/adminCaptionSources/captionSources.selectors";
import type { Schemas } from "@/entities/adminCaptionSources/captionSources.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const DAY_MS = 86_400_000;

type State = Schemas["CaptionSourcesView"];

// In memory, like the backend's rows: reloading the page keeps it, restarting the dev server resets it.
// It starts as a fresh install: the first policy, no key saved and no call made.
const state: State = {
  version: 1,
  dailyRequestsPerUser: 30,
  sources: [
    { source: "YOUTUBE", available: true, enabled: true },
    { source: "DAMI", available: true, enabled: true, dailyCostCapMicros: 160_000 },
    { source: "SUPADATA", available: true, enabled: true, dailyCallCap: 3 },
    { source: "STREAMERS", available: false, enabled: false, dailyCostCapMicros: 160_000 },
    { source: "DEAPI", available: false, enabled: false, dailyCostCapMicros: 160_000 },
    { source: "AVAILABILITY", available: true, enabled: true, dailyCostCapMicros: 50_000 },
  ],
  keys: Object.values(CAPTION_PROVIDER_CODES).map((provider) => ({ provider, rejected: false })),
  today: Object.values(CAPTION_SOURCE_CODES).map((source) => ({
    source,
    calls: 0,
    settled: 0,
    successes: 0,
    costMicros: 0,
  })),
  todayResetsAt: new Date(new Date().setUTCHours(24, 0, 0, 0)).toISOString(),
  periods: Object.values(CAPTION_SOURCE_CODES).map((source) => ({
    source,
    last7Days: { calls: 0, successes: 0, costMicros: 0 },
    last30Days: { calls: 0, successes: 0, costMicros: 0 },
  })),
};
const changes: Schemas["CaptionChangeSetView"][] = [];

function record(author: string, items: Schemas["CaptionChangeView"][]) {
  changes.unshift({ id: String(changes.length + 1), at: new Date().toISOString(), author, changes: items });
}

const dayBefore = (offset: number) => new Date(Date.now() - offset * DAY_MS).toISOString().slice(0, 10);

/** Every account and day of the period, all without a call: the mock never calls a provider. */
function usage(period: number): Schemas["CaptionProviderUsageView"][] {
  return Object.values(CAPTION_PROVIDER_CODES).map((provider) => ({
    provider,
    days: Array.from({ length: period }, (_, index) => ({
      day: dayBefore(period - 1 - index),
      calls: 0,
      settled: 0,
      successes: 0,
      costMicros: 0,
    })),
  }));
}

const invalid = (path: string, detail: string) =>
  problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, detail, PROBLEM_TYPES.VALIDATION);

const providerOf = (code: string | undefined) =>
  Object.values(CAPTION_PROVIDER_CODES).find((value) => value === code);

function setKey(
  provider: Schemas["CaptionProviderKeyView"]["provider"],
  next: Partial<State["keys"][number]>,
) {
  state.keys = state.keys.map((key) =>
    key.provider === provider ? { provider, rejected: false, ...next } : key,
  );
}

export const captionSourceRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: CAPTION_API.ROOT,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_SOURCE_MANAGE);
      return "error" in auth ? auth.error : json(state);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: CAPTION_API.ROOT,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_SOURCE_MANAGE);
      if ("error" in auth) return auth.error;
      if (request.headers.get(HTTP_HEADERS.IF_MATCH) !== `"${state.version}"`) {
        return problem(
          path,
          HTTP_STATUS.CONFLICT,
          CAPTION_CONFLICT_CODE,
          "Changed by someone else",
          undefined,
          {
            current: state,
          },
        );
      }
      const body = (await request.json()) as Schemas["SaveCaptionPolicyRequest"];
      // The save names only the editable fields; what the server owns stays as it is.
      const sources: State["sources"] = body.sources.map((item) => {
        const stored = state.sources.find((source) => source.source === item.source);
        return { ...item, available: stored?.available ?? false, restingUntil: stored?.restingUntil };
      });
      const dailyRequestsPerUser = body.dailyRequestsPerUser ?? state.dailyRequestsPerUser;
      const next: State = { ...state, sources };
      const made = captionChanges(
        toCaptionSourcesModel(state).settings,
        toCaptionSourcesModel(next).settings,
      );
      const items: Schemas["CaptionChangeView"][] = made.map((change) => ({
        kind: change.kind.toUpperCase() as Schemas["CaptionChangeView"]["kind"],
        source: body.sources.find((item) => toSourceId(item.source) === change.sourceId)?.source,
      }));
      if (dailyRequestsPerUser !== state.dailyRequestsPerUser) items.push({ kind: "REQUEST_LIMIT" });
      if (items.length) {
        record(auth.user.displayName, items);
        state.sources = sources;
        state.dailyRequestsPerUser = dailyRequestsPerUser;
        state.version += 1;
      }
      return json(state);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: CAPTION_API.KEY,
    handler: async ({ request, path, params }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_KEY_MANAGE);
      if ("error" in auth) return auth.error;
      const provider = providerOf(params.provider);
      const { key } = (await request.json()) as Schemas["SaveProviderKeyRequest"];
      if (
        !provider ||
        key.length < CAPTION_KEY_MIN_LENGTH ||
        key.length > CAPTION_KEY_MAX_LENGTH ||
        /\s/.test(key)
      ) {
        return invalid(path, "The key is not in the expected form.");
      }
      setKey(provider, {
        lastFour: key.slice(-CAPTION_KEY_VISIBLE_CHARS),
        savedBy: auth.user.displayName,
        savedAt: new Date().toISOString(),
      });
      record(auth.user.displayName, [{ kind: "KEY_SAVED", provider }]);
      return json(state);
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: CAPTION_API.KEY,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_KEY_MANAGE);
      if ("error" in auth) return auth.error;
      const provider = providerOf(params.provider);
      if (!provider) return invalid(path, "Unknown provider.");
      setKey(provider, {});
      record(auth.user.displayName, [{ kind: "KEY_REMOVED", provider }]);
      return json(state);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: CAPTION_API.CHANGES,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_SOURCE_MANAGE);
      return "error" in auth ? auth.error : json({ items: changes, hasNext: false });
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: CAPTION_API.USAGE,
    handler: ({ request, path, query }) => {
      const auth = guard(request, path, PERMISSIONS.CAPTION_SOURCE_MANAGE);
      return "error" in auth ? auth.error : json(usage(Number(query.get("days") ?? 7)));
    },
  },
];
