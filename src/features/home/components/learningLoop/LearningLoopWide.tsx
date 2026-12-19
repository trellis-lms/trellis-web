import { useTranslations } from "next-intl";
import { LoopBelt, LoopBranch } from "./LoopBelt";
import { LoopLabel } from "./LoopLabel";
import { LoopCentre, LoopStation } from "./LoopStation";
import {
  ARC_DASH,
  DOT_RADIUS,
  GRID_STEP,
  LABEL_SIZES,
  NOTE_SIZES,
  SLAB_EXTENT,
  SLAB_THICKNESS,
  STATION_SCALE,
  WIDE,
} from "./learningLoop.constants";

const GRID_ID = "loop-wide-grid";
const PACKET_COUNT = 4;
/** Below a station: the dot, then the label's top edge. */
const DOT_DROP = 52;
const LABEL_DROP = 60;
const HALO = { rx: 250, ry: 100 };
/** The note starts below the name, which is a different height at each size. */
const NOTE_LEAD = {
  phone: LABEL_SIZES.phone * 1.3,
  tablet: LABEL_SIZES.tablet * 1.3,
  wide: LABEL_SIZES.wide * 1.3,
} as const;
const LABEL_CLASS = "fill-fg-muted font-medium";

/** The learning loop: a U-shaped belt, the stations along it and the AI block between its arms. */
export function LearningLoopWide() {
  const t = useTranslations("home.loop");
  const [cx, cy] = WIDE.centre;
  const stops = [...WIDE.stops].sort((a, b) => a.at[1] - b.at[1]);
  const aiDotY = cy + (SLAB_EXTENT * 2 + SLAB_THICKNESS) * STATION_SCALE + 8;
  return (
    <svg
      viewBox={`0 ${WIDE.top} ${WIDE.width} ${WIDE.height}`}
      role="img"
      aria-label={t("aria")}
      className="block h-auto w-full"
    >
      <defs>
        <pattern id={GRID_ID} width={GRID_STEP} height={GRID_STEP} patternUnits="userSpaceOnUse">
          <circle cx={1} cy={1} r={1} className="fill-border" />
        </pattern>
      </defs>
      <g aria-hidden>
        <rect y={WIDE.top} width={WIDE.width} height={WIDE.height} fill={`url(#${GRID_ID})`} />
        <ellipse cx={cx} cy={cy} rx={HALO.rx} ry={HALO.ry} className="fill-brand/5" />
        {WIDE.arcs.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            className="stroke-border-strong"
            strokeDasharray={ARC_DASH}
            strokeWidth={1.25}
          />
        ))}
        <LoopBranch d={WIDE.branch} />
        <LoopBelt d={WIDE.belt} packets={PACKET_COUNT} />
        {stops.map(({ key, at: [x, y] }) => (
          <LoopStation key={key} art={key} x={x} y={y} />
        ))}
        <LoopCentre x={cx} y={cy} />
        {stops.map(({ key, at: [x, y] }) => (
          <g key={key}>
            <circle cx={x} cy={y + DOT_DROP} r={DOT_RADIUS} className="fill-brand" />
            <LoopLabel
              x={x}
              top={y + LABEL_DROP}
              text={t(`stations.${key}`)}
              sizes={LABEL_SIZES}
              className={LABEL_CLASS}
            />
          </g>
        ))}
        <circle cx={cx} cy={aiDotY} r={DOT_RADIUS} className="fill-brand" />
        <LoopLabel
          x={cx}
          top={aiDotY + 8}
          text={t("stations.ai")}
          sizes={LABEL_SIZES}
          isSingleLine
          className="fill-fg font-semibold"
        />
        <LoopLabel
          x={cx}
          top={aiDotY + 8}
          lead={NOTE_LEAD}
          isHiddenOnPhone
          text={t("aiNote")}
          sizes={NOTE_SIZES}
          isSingleLine
          className="fill-fg-subtle"
        />
      </g>
    </svg>
  );
}
