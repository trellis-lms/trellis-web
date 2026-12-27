"use client";

import { useMemo } from "react";
import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { CaptionTrack } from "@/entities/learning/videoStudy/videoStudy.types";

const CAPTIONS_MODULE = "captions";
const TRACKLIST_OPTION = "tracklist";
const AUTO_GENERATED_KIND = "asr";

export const TRACK_ORIGINS = {
  /** The player answered `getOption("captions", "tracklist")`. */
  PLAYER: "player",
  /** The undocumented call gave nothing, so the fixture's own list is used. */
  FIXTURE: "fixture",
} as const;
export type TrackOrigin = (typeof TRACK_ORIGINS)[keyof typeof TRACK_ORIGINS];

type PlayerTrack = { languageCode: string; kind: string | undefined };

function readPlayerTracks(raw: unknown): PlayerTrack[] {
  if (!Array.isArray(raw)) return [];
  const tracks: PlayerTrack[] = [];
  for (const entry of raw as unknown[]) {
    if (typeof entry !== "object" || entry === null) continue;
    const languageCode: unknown = Reflect.get(entry, "languageCode");
    const kind: unknown = Reflect.get(entry, "kind");
    if (typeof languageCode === "string") {
      tracks.push({ languageCode, kind: typeof kind === "string" ? kind : undefined });
    }
  }
  return tracks;
}

/**
 * The tracks a learner can pick. The player's own list is the preferred source, but reading it uses
 * an undocumented option, so the hook is only a refinement: when the call returns nothing (or the
 * player is not ready) the fixture's list applies, and only tracks that have a transcript are offered.
 */
export function useCaptionTracks(
  isPlayerReady: boolean,
  getOption: (module: string, option: string) => unknown,
  fixtureTracks: readonly CaptionTrack[],
): { tracks: CaptionTrack[]; origin: TrackOrigin } {
  return useMemo(() => {
    const fromPlayer = isPlayerReady ? readPlayerTracks(getOption(CAPTIONS_MODULE, TRACKLIST_OPTION)) : [];
    if (fromPlayer.length === 0) return { tracks: [...fixtureTracks], origin: TRACK_ORIGINS.FIXTURE };
    const confirmed = fixtureTracks.filter(
      (track) =>
        // Neither comes from YouTube, so the player's list cannot confirm them.
        track.kind === TRACK_KINDS.TRANSLATED ||
        track.kind === TRACK_KINDS.CAPTURED ||
        fromPlayer.some(
          (candidate) =>
            candidate.languageCode.startsWith(track.language) &&
            // A track of unknown kind can be either one the player lists.
            (track.kind === TRACK_KINDS.UNKNOWN ||
              (candidate.kind === AUTO_GENERATED_KIND) === (track.kind === TRACK_KINDS.GENERATED)),
        ),
    );
    return confirmed.length > 0
      ? { tracks: confirmed, origin: TRACK_ORIGINS.PLAYER }
      : { tracks: [...fixtureTracks], origin: TRACK_ORIGINS.FIXTURE };
  }, [isPlayerReady, getOption, fixtureTracks]);
}
