import {
  YOUTUBE_HOSTS,
  YOUTUBE_THUMBNAIL_FILES,
  YOUTUBE_THUMBNAIL_PATH,
  type YoutubeThumbnailFile,
} from "@/shared/constants/youtube.constants";

export function thumbnailUrl(
  videoId: string,
  file: YoutubeThumbnailFile = YOUTUBE_THUMBNAIL_FILES.FALLBACK,
): string {
  return `${YOUTUBE_HOSTS.image}${YOUTUBE_THUMBNAIL_PATH}${encodeURIComponent(videoId)}/${file}`;
}
