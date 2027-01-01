import { PERMISSIONS } from "@/entities/auth/auth.constants";
import type {
  FacetCount,
  HiddenVideoPage,
  PublicVideoPage,
  PublicVideoSections,
  VideoReviewPage,
  VideoSortingList,
  VideoVisibility,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_PAGE_SIZE,
  PUBLIC_VIDEO_PATHS,
  PUBLIC_VIDEO_ROW_SIZE,
  PUBLIC_VIDEO_SORTS,
  PUBLIC_VIDEO_TOPICS,
  VIDEO_GROUP_CHOICES,
  VIDEO_SORT_OUTCOMES,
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
  if (name === "topic") return video.topic ?? PUBLIC_VIDEO_TOPICS.OTHER;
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

/** Learners study from this list; a moderator reads it without that permission. */
function readerOf(request: Request, path: string) {
  const moderator = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
  return "error" in moderator ? guard(request, path, PERMISSIONS.VIDEO_STUDY_USE) : moderator;
}

/** The seed is in listing order, so the last row is the newest. */
function ordered(videos: readonly MockPublicVideo[], sort: string | null) {
  if (sort === PUBLIC_VIDEO_SORTS.NEWEST) return videos.toReversed();
  if (sort === PUBLIC_VIDEO_SORTS.SHORTEST)
    return videos.toSorted((left, right) => (left.durationSeconds ?? 0) - (right.durationSeconds ?? 0));
  return videos.toSorted((left, right) => right.learners - left.learners);
}

const shown = ({ hidden: _hidden, reason: _reason, changedAt: _changedAt, ...video }: MockPublicVideo) =>
  video;

const facetsOf = (videos: readonly MockPublicVideo[]) => ({
  language: facet(videos, "language"),
  kind: facet(videos, "kind"),
  topic: facet(videos, "topic"),
  level: facet(videos, "level"),
  length: facet(videos, "length"),
  captionKind: facet(videos, "captionKind"),
});

export const publicVideoRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.SECTIONS,
    handler: ({ request, path }) => {
      const auth = readerOf(request, path);
      if ("error" in auth) return auth.error;
      const params = new URL(request.url).searchParams;
      const size = Number(params.get("size")) || PUBLIC_VIDEO_ROW_SIZE;
      const listed = mockPublicVideos.filter((video) => !video.hidden);
      const sections = Object.values(PUBLIC_VIDEO_TOPICS)
        .map((topic) => ({ topic, videos: listed.filter((video) => valueOf(video, "topic") === topic) }))
        .filter((section) => section.videos.length)
        .toSorted(
          (left, right) =>
            Number(left.topic === PUBLIC_VIDEO_TOPICS.OTHER) -
              Number(right.topic === PUBLIC_VIDEO_TOPICS.OTHER) || right.videos.length - left.videos.length,
        )
        .map(({ topic, videos }) => ({
          topic,
          count: videos.length,
          items: ordered(videos, params.get("sort")).slice(0, size).map(shown),
        }));
      return json({
        total: listed.length,
        sections,
        facets: facetsOf(listed),
      } satisfies PublicVideoSections);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.LIST,
    handler: ({ request, path }) => {
      const auth = readerOf(request, path);
      if ("error" in auth) return auth.error;
      const url = new URL(request.url);
      const needle = plain(url.searchParams.get("q")?.trim() ?? "");
      const searched = mockPublicVideos.filter(
        (video) => !video.hidden && plain(`${video.title} ${video.channelName ?? ""}`).includes(needle),
      );
      const listed = ordered(
        searched.filter((video) =>
          FACET_NAMES.every((name) => {
            const wanted = url.searchParams.get(name);
            return !wanted || valueOf(video, name) === wantedValue(name, wanted);
          }),
        ),
        url.searchParams.get("sort"),
      );
      const { page, size } = pageOfQuery(url);
      return json({
        items: slice(listed, page, size).map(shown),
        page,
        size,
        total: listed.length,
        // Counts cover what the search matches, whatever filters are chosen.
        facets: facetsOf(searched),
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
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.TO_REVIEW,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      if ("error" in auth) return auth.error;
      const unsorted = mockPublicVideos.filter((video) => !video.hidden && !video.topic);
      const { page, size } = pageOfQuery(new URL(request.url));
      return json({
        items: slice(unsorted, page, size).map(shown),
        page,
        size,
        total: unsorted.length,
      } satisfies VideoReviewPage);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PUBLIC_VIDEO_PATHS.SORTING,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      if ("error" in auth) return auth.error;
      const wanted = new URL(request.url).searchParams.getAll("videoIds");
      return json({
        items: mockPublicVideos
          .filter((video) => wanted.includes(video.videoId))
          .map((video) => ({
            videoId: video.videoId,
            outcome: video.topic ? VIDEO_SORT_OUTCOMES.SORTED : VIDEO_SORT_OUTCOMES.NOT_SORTABLE,
            isSorting: false,
            topicChoice: VIDEO_GROUP_CHOICES.AUTOMATIC,
            kindChoice: VIDEO_GROUP_CHOICES.AUTOMATIC,
          })),
      } satisfies VideoSortingList);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: PUBLIC_VIDEO_PATHS.GROUPS,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      if ("error" in auth) return auth.error;
      const video = mockPublicVideos.find((candidate) => candidate.videoId === params.videoId);
      if (!video) return problem(path, HTTP_STATUS.NOT_FOUND, NOT_FOUND, "No such video");
      const body: unknown = await request.json();
      const isBody = typeof body === "object" && body !== null;
      const topic: unknown = isBody ? Reflect.get(body, "topic") : undefined;
      const kind: unknown = isBody ? Reflect.get(body, "kind") : undefined;
      if (topic)
        video.topic = Object.values(PUBLIC_VIDEO_TOPICS)
          .filter((value) => value !== PUBLIC_VIDEO_TOPICS.OTHER)
          .find((value) => value === topic);
      if (kind) video.kind = Object.values(PUBLIC_VIDEO_KINDS).find((value) => value === kind);
      return new Response(null, { status: HTTP_STATUS.NO_CONTENT });
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: PUBLIC_VIDEO_PATHS.SORT_AGAIN,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.PUBLIC_VIDEO_MODERATE);
      return "error" in auth ? auth.error : new Response(null, { status: HTTP_STATUS.ACCEPTED });
    },
  },
];
