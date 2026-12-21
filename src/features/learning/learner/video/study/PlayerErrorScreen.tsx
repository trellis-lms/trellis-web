"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useRemoveLibraryVideo } from "@/entities/learning/videoStudy/library/videoLibrary.queries";
import { useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { YOUTUBE_HOSTS } from "@/shared/constants/youtube.constants";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ExternalLink } from "@/ui/icons/lucide";
import { BackToLibrary } from "../components/BackToLibrary";
import { PLAYER_ERROR_KINDS, type PlayerErrorKind } from "../hooks/useYouTubePlayer";

type Props = { videoId: string; error: PlayerErrorKind; onRetry: () => void };

/** The player could not open the video: why, and the ways out. */
export function PlayerErrorScreen({ videoId, error, onRetry }: Props) {
  const t = useTranslations("videoStudy"),
    tAll = useTranslations();
  const router = useRouter();
  const removeFromLibrary = useRemoveLibraryVideo();
  return (
    <section className="py-16">
      <ErrorState
        title={t(`playerError.${error}.title`)}
        description={t(`playerError.${error}.description`)}
        retryLabel={t("playerError.retry")}
        onRetry={onRetry}
      />
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          href={`${YOUTUBE_HOSTS.script}/watch?v=${encodeURIComponent(videoId)}`}
          target="_blank"
          rel="noreferrer noopener"
          label={t("playerError.openOnYoutube")}
          icon={<Icon icon={ExternalLink} size="sm" />}
        />
        {error === PLAYER_ERROR_KINDS.UNAVAILABLE ? (
          <Button
            variant="secondary"
            size="sm"
            label={t("playerError.removeFromLibrary")}
            isLoading={removeFromLibrary.isPending}
            onClick={() =>
              removeFromLibrary.mutate(videoId, {
                onSuccess: () => router.push(VIDEO_STUDY_ROUTES.library),
              })
            }
          />
        ) : null}
        <BackToLibrary />
      </div>
      {removeFromLibrary.error ? (
        <p role="alert" className="mt-3 text-center text-sm text-danger">
          {getApiErrorMessage(removeFromLibrary.error, tAll)}
        </p>
      ) : null}
      {error === PLAYER_ERROR_KINDS.CONFIGURATION ? (
        <p className="mt-3 text-center text-xs text-fg-subtle">{t("playerError.configurationHint")}</p>
      ) : null}
    </section>
  );
}
