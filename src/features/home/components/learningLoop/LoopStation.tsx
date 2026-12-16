import type { ReactNode } from "react";
import { IsoBox } from "./IsoBox";
import type { LoopArtKey } from "./learningLoop.constants";
import { SLAB_EXTENT, SLAB_THICKNESS, STATION_SCALE } from "./learningLoop.constants";
import {
  AiArt,
  FlashcardsArt,
  MistakesArt,
  ProgressArt,
  SaveArt,
  ShadowingArt,
  TeacherArt,
  TranscriptArt,
  VideoArt,
} from "./StationArt";

const ART: Record<LoopArtKey, () => ReactNode> = {
  watch: VideoArt,
  transcript: TranscriptArt,
  shadowing: ShadowingArt,
  save: SaveArt,
  flashcards: FlashcardsArt,
  mistakes: MistakesArt,
  progress: ProgressArt,
  teacher: TeacherArt,
};

/** A station: its object standing on an isometric slab, centred on `x`, `y`. */
export function LoopStation({ art, x, y }: { art: LoopArtKey; x: number; y: number }) {
  const Art = ART[art];
  return (
    <g transform={`translate(${x} ${y}) scale(${STATION_SCALE})`}>
      <IsoBox sx={SLAB_EXTENT} sy={SLAB_EXTENT} h={SLAB_THICKNESS} variant="slab" />
      <Art />
    </g>
  );
}

/** The centre block, floating over its own spot of the canvas. */
export function LoopCentre({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${STATION_SCALE})`}>
      <g className="animate-float">
        <AiArt />
      </g>
    </g>
  );
}
