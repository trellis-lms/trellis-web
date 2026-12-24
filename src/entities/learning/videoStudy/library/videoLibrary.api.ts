import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import type { components } from "@/shared/api/generated/openapi";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { VIDEO_STUDY_ME_PATH } from "../videoStudy.api";

export type LibraryVideo = components["schemas"]["LibraryVideoView"];
export type LibraryVideoPage = components["schemas"]["LibraryVideoPage"];
export type OpenLibraryVideoBody = components["schemas"]["OpenLibraryVideoRequest"];
export type ImportLibraryBody = components["schemas"]["ImportVideoLibraryRequest"];
export type ImportLibraryResult = components["schemas"]["LibraryImportView"];
export type VideoNote = components["schemas"]["VideoNoteView"];
export type VideoNotePage = components["schemas"]["VideoNotePage"];
export type VideoNoteBody = components["schemas"]["VideoNoteRequest"];

export const VIDEO_LIBRARY_PATHS = {
  VIDEOS: `${VIDEO_STUDY_ME_PATH}/videos`,
  VIDEO: `${VIDEO_STUDY_ME_PATH}/videos/:videoId`,
  POSITION: `${VIDEO_STUDY_ME_PATH}/videos/:videoId/position`,
  VIDEO_NOTES: `${VIDEO_STUDY_ME_PATH}/videos/:videoId/notes`,
  NOTE: `${VIDEO_STUDY_ME_PATH}/notes/:id`,
  IMPORT: `${VIDEO_STUDY_ME_PATH}/import`,
} as const;

/** The library refuses an empty title, so a video YouTube gave no title for is stored under its id. */
export const libraryTitle = (title: string | undefined, videoId: string) => title?.trim() || videoId;
/** The title to show: empty when the library only holds the stand-in. */
export const shownLibraryTitle = (video: LibraryVideo) => (video.title === video.videoId ? "" : video.title);

/** A note's version is its strong ETag, so `If-Match` is the version in quotes. */
const ifMatch = (version: number) => ({ [HTTP_HEADERS.IF_MATCH]: `"${version}"` });

/** The learner's saved videos, resume positions and notes on the backend. */
export const videoLibraryApi = {
  /** Records that the video was opened: adds it to the library or moves it to the front. */
  open: (videoId: string, body: OpenLibraryVideoBody) =>
    put<LibraryVideo>(VIDEO_LIBRARY_PATHS.VIDEO, body, { pathParams: { videoId } }),
  /** `keepalive` lets the last save of a visit finish while the page is closing. */
  savePosition: (videoId: string, positionMs: number, keepalive = false) =>
    put<undefined>(VIDEO_LIBRARY_PATHS.POSITION, { positionMs }, { pathParams: { videoId }, keepalive }),
  list: (first: number, after: string | undefined, signal?: AbortSignal) =>
    get<LibraryVideoPage>(VIDEO_LIBRARY_PATHS.VIDEOS, {
      params: { [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after },
      signal,
    }),
  detail: (videoId: string, signal?: AbortSignal) =>
    get<LibraryVideo>(VIDEO_LIBRARY_PATHS.VIDEO, { pathParams: { videoId }, signal }),
  remove: (videoId: string) => del<undefined>(VIDEO_LIBRARY_PATHS.VIDEO, { pathParams: { videoId } }),
  /** One-time upload of what the browser kept before the library moved to the server. */
  importLibrary: (body: ImportLibraryBody) => post<ImportLibraryResult>(VIDEO_LIBRARY_PATHS.IMPORT, body),

  notes: (videoId: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<VideoNotePage>(VIDEO_LIBRARY_PATHS.VIDEO_NOTES, {
      pathParams: { videoId },
      params: { [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after },
      signal,
    }),
  addNote: (videoId: string, body: VideoNoteBody, idempotencyKey: string) =>
    post<VideoNote>(VIDEO_LIBRARY_PATHS.VIDEO_NOTES, body, {
      pathParams: { videoId },
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: idempotencyKey },
    }),
  updateNote: (note: VideoNote, body: VideoNoteBody) =>
    put<VideoNote>(VIDEO_LIBRARY_PATHS.NOTE, body, {
      pathParams: { id: note.id },
      headers: ifMatch(note.version),
    }),
  deleteNote: (id: string) => del<undefined>(VIDEO_LIBRARY_PATHS.NOTE, { pathParams: { id } }),
};
