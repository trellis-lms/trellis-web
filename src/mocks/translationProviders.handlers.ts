import { DEFAULT_TRANSLATION_ROUTING } from "@/entities/appConfig/appConfig.constants";
import {
  TRANSLATION_API,
  TRANSLATION_PROVIDER_CONFLICT_CODE,
  TRANSLATION_PROVIDER_KEY_MISSING_CODE,
  TRANSLATION_TEST_OUTCOMES,
} from "@/entities/adminTranslation/translationProviders.constants";
import type { Schemas } from "@/entities/adminTranslation/translationProviders.types";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

type Provider = Schemas["TranslationProviderView"];

const MOCK_MODELS = [
  ["GEMINI", "gemini-3.5-flash-lite"],
  ["ANTHROPIC", "claude-haiku-5-5"],
  ["OPENAI", "gpt-6-luna"],
  ["GOOGLE_TRANSLATE", "nmt"],
] as const;
const MOCK_CHARACTER_LIMIT = 490_000;

let stored: Schemas["TranslationProvidersView"] = {
  version: 0,
  providers: MOCK_MODELS.map(([provider, model]) => ({
    provider,
    model,
    defaultModel: model,
    enabled: false,
    rejected: false,
    inputTokensToday: 0,
    outputTokensToday: 0,
    charactersThisMonth: 0,
    charactersReserved: 0,
    capReached: false,
    monthlyCharLimit: provider === "GOOGLE_TRANSLATE" ? MOCK_CHARACTER_LIMIT : undefined,
  })),
  routing: DEFAULT_TRANSLATION_ROUTING,
  dailyRequestsPerUser: 10,
  dailyRequestsTotal: 200,
  maxTranscriptChars: 60_000,
  requestsToday: 0,
  available: false,
};

function store(next: Schemas["TranslationProvidersView"]) {
  stored = { ...next, available: next.providers.some((item) => item.enabled && item.lastFour) };
  return json(stored);
}

const withProvider = (provider: string, change: (item: Provider) => Provider) =>
  store({
    ...stored,
    providers: stored.providers.map((item) => (item.provider === provider ? change(item) : item)),
  });

export const translationProviderRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: TRANSLATION_API.ROOT,
    handler: ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_PROVIDER_MANAGE);
      return "error" in session ? session.error : json(stored);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: TRANSLATION_API.ROOT,
    handler: async ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_PROVIDER_MANAGE);
      if ("error" in session) return session.error;
      if (request.headers.get(HTTP_HEADERS.IF_MATCH) !== `"${stored.version}"`) {
        return problem(path, HTTP_STATUS.CONFLICT, TRANSLATION_PROVIDER_CONFLICT_CODE, "Changed.");
      }
      const { providers, routing, ...limits } =
        (await request.json()) as Schemas["SaveTranslationProvidersRequest"];
      return store({
        ...stored,
        ...limits,
        routing: routing ?? stored.routing,
        version: stored.version + 1,
        providers: providers.flatMap((item) => {
          const known = stored.providers.find((candidate) => candidate.provider === item.provider);
          return known ? [{ ...known, ...item }] : [];
        }),
      });
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: TRANSLATION_API.CHANGES,
    handler: ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_PROVIDER_MANAGE);
      return "error" in session ? session.error : json({ items: [], hasNext: false });
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: TRANSLATION_API.KEY,
    handler: async ({ request, path, params }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_KEY_MANAGE);
      if ("error" in session) return session.error;
      const { key } = (await request.json()) as Schemas["SaveProviderKeyRequest"];
      return withProvider(params.provider ?? "", (item) => ({
        ...item,
        lastFour: key.slice(-4),
        savedAt: new Date().toISOString(),
        savedBy: session.user.displayName,
        rejected: false,
      }));
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: TRANSLATION_API.KEY,
    handler: ({ request, path, params }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_KEY_MANAGE);
      if ("error" in session) return session.error;
      return withProvider(params.provider ?? "", (item) => ({
        ...item,
        lastFour: undefined,
        savedAt: undefined,
        savedBy: undefined,
      }));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: TRANSLATION_API.PREVIEW,
    handler: async ({ request, path }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_KEY_MANAGE);
      if ("error" in session) return session.error;
      const { text } = (await request.json()) as Schemas["PreviewTranslationRequest"];
      const lines = text.split("\n").filter((line) => line.trim());
      return json({
        outcome: TRANSLATION_TEST_OUTCOMES.OK,
        lines,
        characters: lines.join("").length,
        millis: 120,
      });
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: TRANSLATION_API.TEST,
    handler: ({ request, path, params }) => {
      const session = guard(request, path, PERMISSIONS.TRANSLATION_KEY_MANAGE);
      if ("error" in session) return session.error;
      const saved = stored.providers.find((item) => item.provider === params.provider)?.lastFour;
      return saved
        ? json({ outcome: TRANSLATION_TEST_OUTCOMES.OK })
        : problem(path, HTTP_STATUS.NOT_FOUND, TRANSLATION_PROVIDER_KEY_MISSING_CODE, "No key.");
    },
  },
];
