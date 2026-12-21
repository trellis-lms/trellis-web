import {
  CONTENT_LANGUAGES,
  TRACK_KINDS,
  TRANSCRIPT_STATUSES,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { buildStressSegments, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import type {
  CaptionTrack,
  TranscriptSegment,
  TranscriptView,
} from "@/entities/learning/videoStudy/videoStudy.types";
import { YOUTUBE_HOSTS, YOUTUBE_VIDEO_ID_PATTERN } from "@/shared/constants/youtube.constants";
import { CAPTURE_LANGUAGES, CAPTURE_TRACK_ID } from "../capture/capture.constants";
import type { CapturedTranscript } from "../capture/capturedTranscripts";
import { readUploadedCaptions } from "./uploadedCaptions";

const UPLOAD_TRACK_ID = "upload";

/** A video with no transcript of its own: study captions the learner uploaded, or listen to it. */
function unknownVideo(videoId: string, track: CaptionTrack, segments: TranscriptSegment[]): TranscriptView {
  return {
    status: TRANSCRIPT_STATUSES.READY,
    source: {
      videoId,
      title: videoId,
      channel: "",
      durationSeconds: 0,
      excerptStartMs: 0,
      excerptEndMs: 0,
      license: { name: "", evidenceUrl: "", attribution: "" },
      sourceUrl: `${YOUTUBE_HOSTS.script}/watch?v=${videoId}`,
    },
    tracks: [track],
    segmentsByTrack: { [track.id]: segments },
    glossary: {},
  };
}

/**
 * What the page studies: a fixture video, captions the learner uploaded for an unknown one, or,
 * for any other valid YouTube id, listening mode (with what an earlier listen already wrote).
 */
export function resolveVideo(
  videoId: string,
  stressCount: number | undefined,
  captured: CapturedTranscript | undefined,
): TranscriptView | undefined {
  const fixture = findVideoFixture(videoId);
  const uploaded = readUploadedCaptions(videoId);
  let base: TranscriptView;
  if (fixture) base = fixture;
  else if (uploaded) {
    base = unknownVideo(
      videoId,
      { id: UPLOAD_TRACK_ID, language: CONTENT_LANGUAGES.UNKNOWN, kind: TRACK_KINDS.MANUAL },
      uploaded,
    );
  } else if (YOUTUBE_VIDEO_ID_PATTERN.test(videoId)) {
    base = unknownVideo(
      videoId,
      {
        id: CAPTURE_TRACK_ID,
        language: captured?.language ?? CAPTURE_LANGUAGES[0],
        kind: TRACK_KINDS.CAPTURED,
      },
      captured?.segments ?? [],
    );
  } else return undefined;
  if (stressCount === undefined) return base;
  const track = base.tracks[0];
  return track
    ? { ...base, segmentsByTrack: { ...base.segmentsByTrack, [track.id]: buildStressSegments(stressCount) } }
    : base;
}
