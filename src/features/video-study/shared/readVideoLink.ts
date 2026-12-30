import { parseYoutubeVideoId } from "@/entities/learning/videoStudy/videoStudy.selectors";

/** Keys under `videoStudy.errors`. */
export const VIDEO_LINK_ERRORS = { EMPTY: "empty", INVALID: "invalid" } as const;
type VideoLinkError = (typeof VIDEO_LINK_ERRORS)[keyof typeof VIDEO_LINK_ERRORS];

export type VideoLink =
  { videoId: string; error?: undefined } | { videoId?: undefined; error: VideoLinkError };

/** What a pasted link means to a form: the video it names, or why it cannot be used. */
export function readVideoLink(input: string): VideoLink {
  if (!input.trim()) return { error: VIDEO_LINK_ERRORS.EMPTY };
  const videoId = parseYoutubeVideoId(input);
  return videoId ? { videoId } : { error: VIDEO_LINK_ERRORS.INVALID };
}
