"use client";

import { LISTENING_SOURCES, needsHostedCaptions } from "../shared/studyCapabilities";
import type { FailureCode } from "@/entities/learning/videoStudy/videoStudy.constants";
import { useRouter } from "@/i18n/navigation";
import {
  VIDEO_STUDY_QUERY,
  VIDEO_STUDY_ROUTES,
  VIDEO_STUDY_VIEWS,
} from "@/shared/constants/routes/videoStudy.routes";
import { CAPTURE_TRACK_ID } from "../capture/capture.constants";
import { CaptionFailureState } from "../components/CaptionFailureState";
import { useStudyCapabilities } from "../hooks/useStudyCapabilities";
import { rememberUploadedCaptions } from "../shared/uploadedCaptions";

/** The captions could not be fetched: the same reasons and ways out as the library offers. */
export function StudyCaptionFailure({ videoId, code }: { videoId: string; code: FailureCode }) {
  const router = useRouter();
  const capabilities = useStudyCapabilities();
  return (
    <CaptionFailureState
      code={code}
      needsComputer={needsHostedCaptions(capabilities)}
      onUploaded={(segments) => {
        rememberUploadedCaptions(videoId, segments);
        router.push(VIDEO_STUDY_ROUTES.study(videoId));
      }}
      onWatchOnly={() => router.push(VIDEO_STUDY_ROUTES.study(videoId, { view: VIDEO_STUDY_VIEWS.WATCH }))}
      // Listening mode needs a shared tab's audio, which no phone or tablet browser offers.
      onListen={
        capabilities.listening === LISTENING_SOURCES.TAB_AUDIO
          ? () => router.push(VIDEO_STUDY_ROUTES.study(videoId, { track: CAPTURE_TRACK_ID }))
          : undefined
      }
      // Back to the form with this link filled in, to choose another language.
      onRetry={() =>
        router.push(
          `${VIDEO_STUDY_ROUTES.library}?${new URLSearchParams({ [VIDEO_STUDY_QUERY.LIBRARY_VIDEO]: videoId })}`,
        )
      }
    />
  );
}
