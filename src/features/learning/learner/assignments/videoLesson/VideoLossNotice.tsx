"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { PlayerErrorKind } from "@/features/learning/learner/video/hooks/useYouTubePlayer";
import { YOUTUBE_HOSTS } from "@/shared/constants/youtube.constants";
import { ExternalLink, VideoOff } from "@/ui/icons/lucide";

/** In the player's place when the video cannot be shown: why, and that the lesson goes on. */
export function VideoLossNotice({ videoId, error }: { videoId: string; error: PlayerErrorKind }) {
  const t = useTranslations("videoLessons.student"),
    tStudy = useTranslations("videoStudy.playerError");
  return (
    <div
      role="alert"
      className="flex aspect-video min-w-0 flex-col items-center justify-center gap-3 rounded-card bg-surface-sunken p-4 text-center"
    >
      <Icon icon={VideoOff} size="lg" color="secondary" />
      <div>
        <p className="font-semibold">{tStudy(`${error}.title`)}</p>
        <p className="mt-1 text-sm text-fg-muted">{t("videoLost")}</p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        href={`${YOUTUBE_HOSTS.script}/watch?v=${encodeURIComponent(videoId)}`}
        target="_blank"
        rel="noreferrer noopener"
        icon={<Icon icon={ExternalLink} size="sm" />}
        label={tStudy("openOnYoutube")}
      />
    </div>
  );
}
