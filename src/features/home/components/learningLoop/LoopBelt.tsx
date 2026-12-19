import { cn } from "@/ui/lib/cn";
import { IsoBox } from "./IsoBox";
import { TOP_PLANE_MATRIX } from "./iso";
import { BELT_SLAT_DASH, BELT_WIDTH, PACKET_DELAYS, PACKET_SCALE } from "./learningLoop.constants";

const BELT_EDGE = 2;
/** The belt has a thickness: a darker copy drawn lower is its side face. */
const BELT_DEPTH = 7;

/** A sentence card riding the belt, or a subtitle chip: the things a learner collects along the way. */
function Packet({ d, delay, isChip }: { d: string; delay: string; isChip: boolean }) {
  return (
    <g
      className={cn(
        "animate-travel group-data-[state=armed]/view:animation-paused motion-reduce:hidden",
        delay,
      )}
      // The motion path is the belt itself, so a packet can never leave it. SVG user units, hence no scaling.
      style={{ offsetPath: `path("${d}")`, offsetRotate: "0deg" }}
    >
      <g transform={`scale(${PACKET_SCALE})`}>
        <IsoBox
          y={-5}
          sx={isChip ? 6 : 9}
          sy={isChip ? 5 : 6}
          h={3}
          variant={isChip ? "accent" : "neutral"}
        />
        <g transform={`translate(0 -8) ${TOP_PLANE_MATRIX}`}>
          <rect
            x={-6}
            y={-2.5}
            width={12}
            height={2}
            rx={1}
            className={isChip ? "fill-on-brand" : "fill-brand"}
          />
          {isChip ? null : <rect x={-6} y={1} width={8} height={2} rx={1} className="fill-fg-subtle" />}
        </g>
      </g>
    </g>
  );
}

/** The conveyor: a pale belt with its slats and the sentence cards that travel along it. */
export function LoopBelt({ d, packets = 0 }: { d: string; packets?: number }) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path
        d={d}
        transform={`translate(0 ${BELT_DEPTH})`}
        className="stroke-fg-subtle"
        strokeWidth={BELT_WIDTH + BELT_EDGE}
      />
      <path d={d} className="stroke-border-strong" strokeWidth={BELT_WIDTH + BELT_EDGE} />
      <path d={d} className="stroke-surface-sunken" strokeWidth={BELT_WIDTH} />
      <path
        d={d}
        className="stroke-border-strong"
        strokeWidth={BELT_WIDTH - 1}
        strokeDasharray={BELT_SLAT_DASH}
      />
      {PACKET_DELAYS.slice(0, packets).map((delay, index) => (
        <Packet key={delay} d={d} delay={delay} isChip={index % 2 === 1} />
      ))}
    </g>
  );
}

/** A short feeder belt, drawn plainer than the main one. */
export function LoopBranch({ d }: { d: string }) {
  return (
    <g fill="none">
      <path d={d} className="stroke-border-strong" strokeWidth={BELT_WIDTH / 2 + BELT_EDGE} />
      <path d={d} className="stroke-surface-sunken" strokeWidth={BELT_WIDTH / 2} />
    </g>
  );
}
