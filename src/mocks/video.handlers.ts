import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { randomId } from "@/shared/lib/id";
import {
  VIDEO_TRANSCRIPT_PATH,
  VIDEO_TRANSCRIPTS_PATH,
  type BackendFailureCode,
  type RequestTranscriptBody,
  type SaveTranslationBody,
  type TranscriptResponse,
  type TranslationRequestResponse,
  type TranslationResponse,
  type UpdateVideoLearnerSettingsBody,
  type VideoLearnerResponse,
  VIDEO_STUDY_ME_PATH,
  VIDEO_STUDY_ME_SETTINGS_PATH,
  VIDEO_TRANSLATION_PATH,
  VIDEO_TRANSLATION_REQUEST_PATH,
  VIDEO_TRANSLATION_REQUESTS_PATH,
} from "@/entities/learning/videoStudy/videoStudy.api";
import {
  BACKEND_TRACK_KINDS,
  BACKEND_TRANSCRIPT_STATUSES,
  FAILURE_CODES,
  TRACK_KINDS,
  TRANSLATION_ENGINES,
  VIDEO_LEARNER_DEFAULTS,
  VIDEO_STUDY_LIMITS,
  type FailureCode,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import {
  failureForVideoId,
  findVideoFixture,
  RECENT_VIDEOS,
} from "@/entities/learning/videoStudy/videoStudy.fixtures";
import { VIDEO_WORD_MEANINGS_PATH } from "@/entities/learning/videoStudy/wordMeaning/wordMeaning.api";
import { guard } from "./guard";
import { mockPublicVideos } from "./publicVideos.seed";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const NOT_FOUND = "VIDEO_TRANSCRIPT_NOT_FOUND";
const TRANSLATION_NOT_FOUND = "VIDEO_TRANSLATION_NOT_FOUND";
const TRANSLATION_REQUEST_NOT_FOUND = "VIDEO_TRANSLATION_REQUEST_NOT_FOUND";
const ID_PREFIX = "mock-transcript-";

const BACKEND_FAILURES: Record<FailureCode, BackendFailureCode> = {
  [FAILURE_CODES.NO_CAPTIONS]: "NO_CAPTIONS",
  [FAILURE_CODES.VIDEO_UNAVAILABLE]: "VIDEO_UNAVAILABLE",
  [FAILURE_CODES.LOGIN_REQUIRED]: "LOGIN_REQUIRED",
  [FAILURE_CODES.LANGUAGE_UNAVAILABLE]: "LANGUAGE_UNAVAILABLE",
  [FAILURE_CODES.UPSTREAM_BLOCKED]: "UPSTREAM_BLOCKED",
  [FAILURE_CODES.UPSTREAM_ERROR]: "UPSTREAM_ERROR",
};

type Requested = { id: string; body: RequestTranscriptBody; requestedAt: number };

/** Saved translations of this page load: transcript id -> language -> translation. */
const translations = new Map<string, Map<string, TranslationResponse>>();

/** In-memory video learner profiles keyed by signed-in user id. */
const learners = new Map<string, VideoLearnerResponse>();

function resolveLearner(userId: string): VideoLearnerResponse {
  const existing = learners.get(userId);
  if (existing) return existing;
  const created: VideoLearnerResponse = {
    learnerId: userId,
    timeZone: VIDEO_LEARNER_DEFAULTS.TIME_ZONE,
    serverTranslation: true,
  };
  learners.set(userId, created);
  return created;
}

function isLearnerSettingsBody(value: unknown): value is UpdateVideoLearnerSettingsBody {
  if (typeof value !== "object" || value === null) return false;
  const timeZone = Reflect.get(value, "timeZone");
  return typeof timeZone === "string" && timeZone.trim().length > 0;
}

function isSaveBody(value: unknown): value is SaveTranslationBody {
  return typeof value === "object" && value !== null && Array.isArray(Reflect.get(value, "segments"));
}

/** Requests of this page load, keyed like the backend's unique request key. */
const requests = new Map<string, Requested>();
const requestKey = (body: RequestTranscriptBody) =>
  `${body.videoId}|${body.language}|${body.translateTo ?? ""}`;

function isRequestBody(value: unknown): value is RequestTranscriptBody {
  if (typeof value !== "object" || value === null) return false;
  return (
    typeof Reflect.get(value, "videoId") === "string" && typeof Reflect.get(value, "language") === "string"
  );
}

/** What the worker would have answered by now: pending for a moment, then the fixture or a failure. */
function readyRequest(transcriptId: string, targetLanguage: string): TranslationRequestResponse {
  return { transcriptId, targetLanguage, status: BACKEND_TRANSCRIPT_STATUSES.READY };
}

function viewOf(requested: Requested): TranscriptResponse {
  const { id, body } = requested;
  const base = {
    id,
    videoId: body.videoId,
    language: body.language,
    translateTo: body.translateTo,
    requestedAt: new Date(requested.requestedAt).toISOString(),
    segments: [],
    translation: [],
    availableLanguages: [],
    availableTranslations: [...(translations.get(id)?.keys() ?? [])].sort(),
  };
  if (Date.now() - requested.requestedAt < VIDEO_STUDY_LIMITS.SIMULATED_FETCH_MS) {
    return { ...base, status: BACKEND_TRANSCRIPT_STATUSES.PENDING };
  }
  const completedAt = new Date().toISOString();
  const fixture = findVideoFixture(body.videoId);
  if (!fixture) {
    return {
      ...base,
      status: BACKEND_TRANSCRIPT_STATUSES.FAILED,
      failureCode: BACKEND_FAILURES[failureForVideoId(body.videoId)],
      completedAt,
    };
  }
  const track =
    fixture.tracks.find(
      (candidate) => candidate.language === body.language && candidate.kind === TRACK_KINDS.MANUAL,
    ) ??
    fixture.tracks.find(
      (candidate) => candidate.language === body.language && candidate.kind === TRACK_KINDS.GENERATED,
    );
  if (!track) {
    return {
      ...base,
      status: BACKEND_TRANSCRIPT_STATUSES.FAILED,
      failureCode: "LANGUAGE_UNAVAILABLE",
      completedAt,
    };
  }
  const translation = body.translateTo
    ? fixture.tracks.find((candidate) => candidate.language === body.translateTo && candidate.id !== track.id)
    : undefined;
  return {
    ...base,
    status: BACKEND_TRANSCRIPT_STATUSES.READY,
    completedAt,
    video: { title: fixture.source.title, channelName: fixture.source.channel },
    track: {
      kind: track.kind === TRACK_KINDS.GENERATED ? BACKEND_TRACK_KINDS.GENERATED : BACKEND_TRACK_KINDS.MANUAL,
      sourceLanguage: track.language,
      kindKnown: true,
    },
    segments: fixture.segmentsByTrack[track.id] ?? [],
    translation: translation ? (fixture.segmentsByTrack[translation.id] ?? []) : [],
  };
}

/** A public video is already stored: it plays the first sample's captions under its own name. */
function publicTranscript(id: string | undefined): TranscriptResponse | undefined {
  const video = mockPublicVideos.find((candidate) => candidate.transcriptId === id);
  const sample = RECENT_VIDEOS[0] && findVideoFixture(RECENT_VIDEOS[0].videoId);
  const track = sample?.tracks[0];
  if (!video || !sample || !track) return undefined;
  const now = new Date().toISOString();
  return {
    id: video.transcriptId,
    videoId: video.videoId,
    language: video.language,
    status: BACKEND_TRANSCRIPT_STATUSES.READY,
    requestedAt: now,
    completedAt: now,
    video: { title: video.title, channelName: video.channelName },
    track: { kind: video.captionKind, sourceLanguage: video.language, kindKnown: true },
    segments: sample.segmentsByTrack[track.id] ?? [],
    translation: [],
    availableLanguages: [],
    availableTranslations: [],
  };
}

export const videoRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: VIDEO_WORD_MEANINGS_PATH,
    // The sample backend asks nobody: every word gets the same made-up entry.
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      return json({
        meaning: "Sample meaning",
        wordClass: "OTHER",
        explanation: "The sample backend has no dictionary.",
        pronunciation: "",
        reading: "",
        cardPronunciation: [],
      });
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: VIDEO_TRANSCRIPTS_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isRequestBody(body) || !YOUTUBE_VIDEO_ID_PATTERN.test(body.videoId)) {
        return problem(
          path,
          HTTP_STATUS.BAD_REQUEST,
          VALIDATION_FAILED,
          "videoId must be a YouTube video id",
        );
      }
      const key = requestKey(body);
      const existing = requests.get(key);
      if (existing) return json(viewOf(existing));
      const created: Requested = { id: randomId(ID_PREFIX), body, requestedAt: Date.now() };
      requests.set(key, created);
      return json(viewOf(created), HTTP_STATUS.ACCEPTED);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_TRANSCRIPT_PATH,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const found = [...requests.values()].find((candidate) => candidate.id === params.id);
      const stored = found ? viewOf(found) : publicTranscript(params.id);
      return stored ? json(stored) : problem(path, HTTP_STATUS.NOT_FOUND, NOT_FOUND, "No such transcript");
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_TRANSLATION_PATH,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const found = translations.get(params.id ?? "")?.get(params.language ?? "");
      return found
        ? json(found)
        : problem(path, HTTP_STATUS.NOT_FOUND, TRANSLATION_NOT_FOUND, "No such translation");
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: VIDEO_TRANSLATION_PATH,
    handler: async ({ params, request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      const id = params.id ?? "";
      const language = params.language ?? "";
      if (!isSaveBody(body)) {
        return problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, "segments are required");
      }
      const byLanguage = translations.get(id) ?? new Map<string, TranslationResponse>();
      // As on the backend, the first translation saved for a language is kept.
      const saved = byLanguage.get(language) ?? {
        transcriptId: id,
        targetLanguage: language,
        engine: body.engine,
        segments: body.segments,
        // A browser translation never brings words.
        words: [],
        createdAt: new Date().toISOString(),
      };
      byLanguage.set(language, saved);
      translations.set(id, byLanguage);
      return json(saved);
    },
  },
  {
    // The mock "server" answers at once with the source text marked by the target language, so the
    // bilingual view can be tried without a translation provider.
    method: HTTP_METHODS.POST,
    pattern: VIDEO_TRANSLATION_REQUESTS_PATH,
    handler: async ({ params, request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      const id = params.id ?? "";
      const found = [...requests.values()].find((candidate) => candidate.id === id);
      const language =
        typeof body === "object" && body !== null ? Reflect.get(body, "targetLanguage") : undefined;
      if (!found || typeof language !== "string") {
        return problem(path, HTTP_STATUS.NOT_FOUND, NOT_FOUND, "No such transcript");
      }
      const byLanguage = translations.get(id) ?? new Map<string, TranslationResponse>();
      if (!byLanguage.has(language)) {
        byLanguage.set(language, {
          transcriptId: id,
          targetLanguage: language,
          engine: TRANSLATION_ENGINES.SERVER_MACHINE,
          segments: viewOf(found).segments.map((segment) => ({
            ...segment,
            text: `[${language}] ${segment.text}`,
          })),
          // No model picks words here; the lesson editor then says they are added by hand.
          words: [],
          createdAt: new Date().toISOString(),
        });
        translations.set(id, byLanguage);
      }
      return json(readyRequest(id, language));
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_TRANSLATION_REQUEST_PATH,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      return translations.get(params.id ?? "")?.has(params.language ?? "")
        ? json(readyRequest(params.id ?? "", params.language ?? ""))
        : problem(path, HTTP_STATUS.NOT_FOUND, TRANSLATION_REQUEST_NOT_FOUND, "No such translation request");
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_STUDY_ME_PATH,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      return json(resolveLearner(auth.user.id));
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: VIDEO_STUDY_ME_SETTINGS_PATH,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isLearnerSettingsBody(body)) {
        return problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, "Invalid video learner settings");
      }
      const next: VideoLearnerResponse = {
        ...resolveLearner(auth.user.id),
        timeZone: body.timeZone.trim(),
      };
      learners.set(auth.user.id, next);
      return json(next);
    },
  },
];
