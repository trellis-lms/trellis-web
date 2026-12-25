import { expect, it } from "vitest";
import { LOOKUP_FAILURES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import type { TranscriptResponse } from "@/entities/learning/videoStudy/videoStudy.api";
import { lessonFromTranscript, lookupFailureOf } from "../videoLessons.create";

const failed = (failureCode?: string) => ({ failureCode }) as TranscriptResponse;

it("tells a problem of the video from one that may pass", () => {
  expect(lookupFailureOf(failed("NO_CAPTIONS"))).toBe(LOOKUP_FAILURES.NO_CAPTIONS);
  expect(lookupFailureOf(failed("LOGIN_REQUIRED"))).toBe(LOOKUP_FAILURES.UNAVAILABLE);
  expect(lookupFailureOf(failed("SOMETHING_NEW"))).toBe(LOOKUP_FAILURES.SERVICE);
  expect(lookupFailureOf(failed())).toBe(LOOKUP_FAILURES.SERVICE);
});

it("starts a server lesson that keeps its transcript and has sentences picked", () => {
  const draft = lessonFromTranscript(
    {
      id: "transcript-1",
      videoId: "video-1",
      language: "en",
      video: { title: "Sample talk", channelName: "Sample channel" },
      segments: [{ startMs: 0, endMs: 4200, text: "The little bird is looking for its family today." }],
      translation: [],
      availableTranslations: [],
    } as unknown as TranscriptResponse,
    "vi",
  );
  expect(draft).toMatchObject({
    transcriptId: "transcript-1",
    title: "Sample talk",
    durationSeconds: 4,
    isStored: true,
    keyCueIndexes: [0],
  });
  expect(draft.reading).toBeUndefined();
});
