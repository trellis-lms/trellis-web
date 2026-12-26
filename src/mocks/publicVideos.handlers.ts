import { PERMISSIONS } from "@/entities/auth/auth.constants";
import type {
  FacetCount,
  HiddenVideoPage,
  PublicVideoPage,
  VideoVisibility,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_PAGE_SIZE,
  PUBLIC_VIDEO_PATHS,
  VISIBILITY_REASON_MAX_LENGTH,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { guard } from "./guard";
import { mockPublicVideos, type MockPublicVideo } from "./publicVideos.seed";
import { json, problem, type MockRoute } from "./router";

const VALIDATION_FAILED = "VALIDATION_FAILED";
const NOT_FOUND = "PUBLIC_VIDEO_NOT_FOUND";
const FACET_NAMES = ["language", "kind", "topic", "level", "length", "captionKind"] as const;
type FacetName = (typeof FACET_NAMES)[number];

/** The language facet and filter mean what is spoken, not the captions a video opens with. */
function valueOf(video: MockPublicVideo, name: FacetName): string | undefined {
  if (name === "length") return video.lengthBand;
  return name === "language" ? video.spokenLanguage : video[name];
}

/** Any tag may be asked for; regions and scripts fold into the base language. */
const wantedValue = (name: FacetName, raw: string) =>
  name === "language" ? raw.split("-")[0]?.toLowerCase() : raw;

/** Accents do not count in a search, as on the backend. */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

function facet(videos: readonly MockPublicVideo[], name: FacetName): FacetCount[] {
  const counts = new Map<string, number>();
  for (const video of videos) {
    const value = valueOf(video, name);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([value, count]) => ({ value, count }));
}

function pageOfQuery(url: URL) {
  const page = Math.max(0, Number(url.searchParams.get("page")) || 0);
  const size = Number(url.searchParams.get("size")) || PUBLIC_VIDEO_PAGE_SIZE;
  return { page, size };
}

const slice = <T>(items: readonly T[], page: number, size: number) =>
  items.slice(page * size, (page + 1) * size);

export const publicVideoRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.LIST,
    handler: ({ request, path }) => {
      // Learners study from this list; a moderator reads it without that permission.
      const moderator = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      const auth = "error" in moderator ? guard(request, path, PERMISSIONS.VIDEO_STUDY_USE) : moderator;
      if ("error" in auth) return auth.error;
      const url = new URL(request.url);
      const needle = plain(url.searchParams.get("q")?.trim() ?? "");
      const searched = mockPublicVideos.filter(
        (video) => !video.hidden && plain(`${video.title} ${video.channelName ?? ""}`).includes(needle),
      );
      const listed = searched
        .filter((video) =>
          FACET_NAMES.every((name) => {
            const wanted = url.searchParams.get(name);
            return !wanted || valueOf(video, name) === wantedValue(name, wanted);
          }),
        )
        .toSorted((left, right) => right.learners - left.learners);
      const { page, size } = pageOfQuery(url);
      return json({
        items: slice(listed, page, size).map(
          ({ hidden: _hidden, reason: _reason, changedAt: _changedAt, ...video }) => video,
        ),
        page,
        size,
        total: listed.length,
        // Counts cover what the search matches, whatever filters are chosen.
        facets: {
          language: facet(searched, "language"),
          kind: facet(searched, "kind"),
          topic: facet(searched, "topic"),
          level: facet(searched, "level"),
          length: facet(searched, "length"),
          captionKind: facet(searched, "captionKind"),
        },
      } satisfies PublicVideoPage);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.HIDDEN,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      if ("error" in auth) return auth.error;
      const hidden = mockPublicVideos
        .filter((video) => video.hidden)
        .toSorted((left, right) => (right.changedAt ?? "").localeCompare(left.changedAt ?? ""));
      const { page, size } = pageOfQuery(new URL(request.url));
      return json({
        items: slice(hidden, page, size).map((video) => ({
          videoId: video.videoId,
          title: video.title,
          channelName: video.channelName,
          learners: video.learners,
          reason: video.reason,
          hiddenAt: video.changedAt ?? "",
        })),
        page,
        size,
        total: hidden.length,
      } satisfies HiddenVideoPage);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: PUBLIC_VIDEO_PATHS.VISIBILITY,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      const isBody = typeof body === "object" && body !== null;
      const hidden: unknown = isBody ? Reflect.get(body, "hidden") : undefined;
      const rawReason: unknown = isBody ? Reflect.get(body, "reason") : undefined;
      const reason = typeof rawReason === "string" ? rawReason.trim() || undefined : undefined;
      if (
        typeof hidden !== "boolean" ||
        (hidden && !reason) ||
        (reason?.length ?? 0) > VISIBILITY_REASON_MAX_LENGTH
      )
        return problem(
          path,
          HTTP_STATUS.BAD_REQUEST,
          VALIDATION_FAILED,
          "A reason is required to hide a video.",
          PROBLEM_TYPES.VALIDATION,
        );
      const video = mockPublicVideos.find((candidate) => candidate.videoId === params.videoId);
      if (!video) return problem(path, HTTP_STATUS.NOT_FOUND, NOT_FOUND, "No such video");
      const changedAt = new Date().toISOString();
      Object.assign(video, { hidden, reason, changedAt });
      return json({ videoId: video.videoId, hidden, reason, changedAt } satisfies VideoVisibility);
    },
  },
];
