/** Query parameters of the study route, shared by the link builder and the page that reads them. */
export const VIDEO_STUDY_QUERY = {
  LIBRARY_VIDEO: "video",
  TRACK: "track",
  TRANSLATION: "translation",
  VIEW: "view",
  /** Backend transcript id; absent for the samples, uploads and listening mode. */
  TRANSCRIPT: "transcript",
  /** Second of the video to start at. */
  START: "t",
  /** Development only: study a synthetic transcript of this many sentences. */
  STRESS: "stress",
} as const;

/** `watch` is the view-only mode: the player with YouTube's own captions, no study features. */
export const VIDEO_STUDY_VIEWS = { WATCH: "watch" } as const;
export type VideoStudyView = (typeof VIDEO_STUDY_VIEWS)[keyof typeof VIDEO_STUDY_VIEWS];

/** Focus-mode routes for studying a YouTube video; behind `(protected)`, keeping `/video` for CSP. */
export const VIDEO_STUDY_ROUTES = {
  library: "/video",
  publicList: "/video/public",
  /** The library with a video already in its link field, as the home page sends it on. */
  libraryWith: (videoId: string) =>
    `/video?${VIDEO_STUDY_QUERY.LIBRARY_VIDEO}=${encodeURIComponent(videoId)}`,
  study: (
    videoId: string,
    query?: {
      track?: string;
      translation?: string;
      view?: VideoStudyView;
      transcript?: string;
      startSeconds?: number;
    },
  ) => {
    const params = new URLSearchParams();
    if (query?.transcript) params.set(VIDEO_STUDY_QUERY.TRANSCRIPT, query.transcript);
    if (query?.track) params.set(VIDEO_STUDY_QUERY.TRACK, query.track);
    if (query?.translation) params.set(VIDEO_STUDY_QUERY.TRANSLATION, query.translation);
    if (query?.view) params.set(VIDEO_STUDY_QUERY.VIEW, query.view);
    if (query?.startSeconds !== undefined)
      params.set(VIDEO_STUDY_QUERY.START, String(Math.max(0, Math.floor(query.startSeconds))));
    const suffix = params.size > 0 ? `?${params.toString()}` : "";
    return `/video/${encodeURIComponent(videoId)}${suffix}`;
  },
} as const;
