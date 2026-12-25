import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  VIDEO_LIBRARY_PATHS,
  type ImportLibraryBody,
  type ImportLibraryResult,
  type LibraryVideo,
  type LibraryVideoPage,
  type OpenLibraryVideoBody,
  type VideoNote,
  type VideoNoteBody,
  type VideoNotePage,
} from "@/entities/learning/videoStudy/library/videoLibrary.api";
import { VIDEO_LIBRARY_ERRORS } from "@/entities/learning/videoStudy/library/videoLibrary.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { guard } from "./guard";
import { json, noContent, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const DEFAULT_FIRST = 20;
const MAX_FIRST = 100;
const MAX_NOTE_LENGTH = 2000;
const MAX_IMPORTED_VIDEOS = 50;
const MAX_IMPORTED_NOTES = 500;
const MS_PER_SECOND = 1000;
const MAX_POSITION_MS = 24 * 60 * 60 * MS_PER_SECOND;

/** One learner's library of this page load, keyed by the signed-in user id. */
type Library = {
  videos: Map<string, LibraryVideo>;
  notes: Map<string, VideoNote>;
  /** First answer per `Idempotency-Key`, replayed on a retry like the backend does. */
  noteKeys: Map<string, VideoNote>;
  nextNoteId: number;
};
const libraries = new Map<string, Library>();

function libraryOf(userId: string): Library {
  const existing = libraries.get(userId);
  if (existing) return existing;
  const created: Library = { videos: new Map(), notes: new Map(), noteKeys: new Map(), nextNoteId: 1 };
  libraries.set(userId, created);
  return created;
}

/** The videos of one learner's library, last opened first. */
export function recentLibraryVideos(userId: string): LibraryVideo[] {
  return [...libraryOf(userId).videos.values()].toSorted((left, right) =>
    right.lastOpenedAt.localeCompare(left.lastOpenedAt),
  );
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

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function text(value: unknown, max: number): string | undefined {
  return typeof value === "string" && value.trim() !== "" && value.length <= max ? value : undefined;
}

function openBody(value: unknown): OpenLibraryVideoBody | undefined {
  if (!isObject(value)) return undefined;
  const title = text(value.title, 500);
  if (title === undefined) return undefined;
  return {
    title,
    channelName: typeof value.channelName === "string" ? value.channelName.slice(0, 300) : undefined,
    durationSeconds: typeof value.durationSeconds === "number" ? value.durationSeconds : undefined,
    language: typeof value.language === "string" ? value.language : undefined,
    transcriptId: typeof value.transcriptId === "string" ? value.transcriptId : undefined,
  };
}

function noteBody(value: unknown): VideoNoteBody | undefined {
  if (!isObject(value)) return undefined;
  const body = text(value.body, MAX_NOTE_LENGTH);
  const atMs = value.atMs;
  if (body === undefined || typeof atMs !== "number" || atMs < 0 || atMs > MAX_POSITION_MS) return undefined;
  return { atMs, body };
}

const byTimeline = (left: VideoNote, right: VideoNote) =>
  left.atMs - right.atMs || Number(left.id) - Number(right.id);

const notesOf = (library: Library, videoId: string) =>
  [...library.notes.values()].filter((note) => note.videoId === videoId).toSorted(byTimeline);

const invalid = (path: string, detail: string) =>
  problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, detail);
const noEntry = (path: string, videoId: string) =>
  problem(
    path,
    HTTP_STATUS.NOT_FOUND,
    VIDEO_LIBRARY_ERRORS.ENTRY_NOT_FOUND,
    `Video ${videoId} is not in the library`,
  );
const noNote = (path: string, id: string) =>
  problem(path, HTTP_STATUS.NOT_FOUND, VIDEO_LIBRARY_ERRORS.NOTE_NOT_FOUND, `Video note ${id} not found`);

/** `"7"` back to 7, as the backend reads `If-Match`. */
function expectedVersion(request: Request): number | undefined {
  const raw = request.headers.get(HTTP_HEADERS.IF_MATCH)?.replace(/^W\//, "").replaceAll('"', "");
  const version = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(version) ? version : undefined;
}

export const videoLibraryRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.PUT,
    pattern: VIDEO_LIBRARY_PATHS.VIDEO,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const videoId = params.videoId ?? "";
      const body = openBody(await request.json());
      if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId) || !body) return invalid(path, "Invalid video");
      const library = libraryOf(auth.user.id);
      const previous = library.videos.get(videoId);
      const entry: LibraryVideo = {
        videoId,
        title: body.title,
        channelName: body.channelName ?? previous?.channelName,
        durationSeconds: body.durationSeconds ?? previous?.durationSeconds,
        language: body.language ?? previous?.language,
        transcriptId: body.transcriptId ?? previous?.transcriptId,
        resumePositionMs: previous?.resumePositionMs ?? 0,
        lastOpenedAt: new Date().toISOString(),
        version: (previous?.version ?? 0) + 1,
      };
      library.videos.set(videoId, entry);
      return json(entry);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: VIDEO_LIBRARY_PATHS.POSITION,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const videoId = params.videoId ?? "";
      const entry = libraryOf(auth.user.id).videos.get(videoId);
      if (!entry) return noEntry(path, videoId);
      const body: unknown = await request.json();
      const positionMs = isObject(body) ? body.positionMs : undefined;
      if (typeof positionMs !== "number" || positionMs < 0 || positionMs > MAX_POSITION_MS) {
        return invalid(path, "positionMs must lie on the video timeline");
      }
      libraryOf(auth.user.id).videos.set(videoId, {
        ...entry,
        // Like the backend, a position past the known video length is stored as the length.
        resumePositionMs: Math.min(
          Math.round(positionMs),
          entry.durationSeconds === undefined
            ? Number.POSITIVE_INFINITY
            : entry.durationSeconds * MS_PER_SECOND,
        ),
        version: entry.version + 1,
      });
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_LIBRARY_PATHS.VIDEOS,
    handler: ({ request, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const recent = recentLibraryVideos(auth.user.id);
      const offset = decodeCursor(query.get(CURSOR_QUERY.AFTER));
      const first = firstParam(query);
      const hasNext = offset + first < recent.length;
      const page: LibraryVideoPage = {
        items: recent.slice(offset, offset + first),
        hasNext,
        ...(hasNext ? { nextCursor: encodeCursor(offset + first) } : {}),
      };
      return json(page);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_LIBRARY_PATHS.VIDEO,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const videoId = params.videoId ?? "";
      const entry = libraryOf(auth.user.id).videos.get(videoId);
      return entry ? json(entry) : noEntry(path, videoId);
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: VIDEO_LIBRARY_PATHS.VIDEO,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      libraryOf(auth.user.id).videos.delete(params.videoId ?? "");
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: VIDEO_LIBRARY_PATHS.IMPORT,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isObject(body) || !Array.isArray(body.videos)) return invalid(path, "videos is required");
      const videos: ImportLibraryBody["videos"] = body.videos;
      const notes: NonNullable<ImportLibraryBody["notes"]> = Array.isArray(body.notes) ? body.notes : [];
      if (videos.length > MAX_IMPORTED_VIDEOS || notes.length > MAX_IMPORTED_NOTES) {
        return invalid(path, "Too many items");
      }
      const library = libraryOf(auth.user.id);
      let videosChanged = 0;
      for (const video of videos) {
        if (!YOUTUBE_VIDEO_ID_PATTERN.test(video.videoId) || !text(video.title, 500)) {
          return invalid(path, "Invalid video");
        }
        const existing = library.videos.get(video.videoId);
        // Never moves a video back in time, so importing twice changes nothing.
        if (existing && existing.lastOpenedAt >= video.lastOpenedAt) continue;
        library.videos.set(video.videoId, {
          videoId: video.videoId,
          title: video.title,
          channelName: video.channelName ?? existing?.channelName,
          durationSeconds: video.durationSeconds ?? existing?.durationSeconds,
          language: video.language ?? existing?.language,
          transcriptId: existing?.transcriptId,
          resumePositionMs: existing?.resumePositionMs ?? 0,
          lastOpenedAt: video.lastOpenedAt,
          version: (existing?.version ?? 0) + 1,
        });
        videosChanged += 1;
      }
      let notesAdded = 0;
      for (const note of notes) {
        const duplicate = notesOf(library, note.videoId).some(
          (stored) => stored.atMs === note.atMs && stored.body === note.body,
        );
        if (duplicate) continue;
        const id = String(library.nextNoteId++);
        library.notes.set(id, {
          id,
          videoId: note.videoId,
          atMs: note.atMs,
          body: note.body,
          createdAt: note.createdAt,
          updatedAt: new Date().toISOString(),
          version: 1,
        });
        notesAdded += 1;
      }
      const result: ImportLibraryResult = { videosChanged, notesAdded };
      return json(result);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: VIDEO_LIBRARY_PATHS.VIDEO_NOTES,
    handler: ({ request, params, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const notes = notesOf(libraryOf(auth.user.id), params.videoId ?? "");
      const offset = decodeCursor(query.get(CURSOR_QUERY.AFTER));
      const first = firstParam(query);
      const hasNext = offset + first < notes.length;
      const page: VideoNotePage = {
        items: notes.slice(offset, offset + first),
        hasNext,
        ...(hasNext ? { nextCursor: encodeCursor(offset + first) } : {}),
      };
      return json(page);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: VIDEO_LIBRARY_PATHS.VIDEO_NOTES,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const videoId = params.videoId ?? "";
      const body = noteBody(await request.json());
      if (!YOUTUBE_VIDEO_ID_PATTERN.test(videoId) || !body) return invalid(path, "Invalid note");
      const library = libraryOf(auth.user.id);
      const key = request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY);
      const replay = key ? library.noteKeys.get(key) : undefined;
      if (replay) return json(replay, HTTP_STATUS.CREATED);
      const now = new Date().toISOString();
      const id = String(library.nextNoteId++);
      const note: VideoNote = { id, videoId, ...body, createdAt: now, updatedAt: now, version: 1 };
      library.notes.set(id, note);
      if (key) library.noteKeys.set(key, note);
      return json(note, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: VIDEO_LIBRARY_PATHS.NOTE,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const id = params.id ?? "";
      const library = libraryOf(auth.user.id);
      const current = library.notes.get(id);
      if (!current) return noNote(path, id);
      const version = expectedVersion(request);
      if (version === undefined) return invalid(path, "If-Match must be an ETag returned by this API");
      if (version !== current.version) {
        return problem(
          path,
          HTTP_STATUS.PRECONDITION_FAILED,
          VIDEO_LIBRARY_ERRORS.NOTE_VERSION_MISMATCH,
          "Video note was changed by someone else",
        );
      }
      const body = noteBody(await request.json());
      if (!body) return invalid(path, "Invalid note");
      const updated: VideoNote = {
        ...current,
        ...body,
        updatedAt: new Date().toISOString(),
        version: current.version + 1,
      };
      library.notes.set(id, updated);
      return json(updated);
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: VIDEO_LIBRARY_PATHS.NOTE,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.VIDEO_STUDY_USE);
      if ("error" in auth) return auth.error;
      const id = params.id ?? "";
      const library = libraryOf(auth.user.id);
      if (!library.notes.delete(id)) return noNote(path, id);
      return noContent();
    },
  },
];
