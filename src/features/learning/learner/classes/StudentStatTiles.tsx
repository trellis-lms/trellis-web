"use client";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { Icon } from "@astryxdesign/core/Icon";
import { Clapperboard, ClipboardCheck, Clock, Send, Trophy } from "@/ui/icons/lucide";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { useIsRouteOpen } from "@/entities/appConfig/appConfig.queries";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

type Tile = {
  key: "toDo" | "handedIn" | "videosDone" | "waiting" | "average";
  icon: LucideIcon;
  tone: string;
};
/** A figure is null where its source could not be read. */
type Figures = Record<Tile["key"], number | null>;
const NO_VALUE = "—";
const TILES: readonly Tile[] = [
  { key: "toDo", icon: ClipboardCheck, tone: "bg-info-subtle" },
  { key: "handedIn", icon: Send, tone: "bg-tint-mint" },
  { key: "videosDone", icon: Clapperboard, tone: "bg-tint-rose" },
  { key: "waiting", icon: Clock, tone: "bg-warning-subtle" },
  { key: "average", icon: Trophy, tone: "bg-tint-amber" },
];

const EXAM_TILES: ReadonlySet<Tile["key"]> = new Set(["handedIn", "waiting", "average"]);

/** What a student plans around: what is open, exams handed in, videos finished, papers awaiting a mark, the average. */
export function StudentStatTiles({ figures, hasExams = true }: { figures: Figures; hasExams?: boolean }) {
  const t = useTranslations("learnerClasses");
  const hasVideo = useIsRouteOpen(VIDEO_STUDY_ROUTES.library);
  const tiles = TILES.filter(
    (tile) => (hasExams || !EXAM_TILES.has(tile.key)) && (hasVideo || tile.key !== "videosDone"),
  );
  const columns = hasVideo ? "lg:grid-cols-5" : "lg:grid-cols-4";
  const count = (value: number | null) => (value === null ? NO_VALUE : String(value));
  const values = {
    toDo: count(figures.toDo),
    handedIn: count(figures.handedIn),
    videosDone: count(figures.videosDone),
    waiting: count(figures.waiting),
    average: figures.average === null ? NO_VALUE : t("gradeValue", { score: figures.average }),
  };
  return (
    <section aria-label={t("stats.label")} className={`grid grid-cols-2 gap-3 ${hasExams ? columns : ""}`}>
      {tiles.map((tile) => (
        <div
          key={tile.key}
          className={`flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4 ${tiles.length % 2 ? "first:col-span-2 lg:first:col-span-1" : ""}`}
        >
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tile.tone}`}>
            <Icon icon={tile.icon} size="sm" />
          </span>
          <span className="min-w-0">
            <span
              className={`block text-xl leading-tight font-semibold ${
                tile.key === "average" && figures.average !== null
                  ? scoreTone(figures.average, GRADE_SCALE)
                  : ""
              }`}
            >
              {values[tile.key]}
            </span>
            <span className="block text-xs leading-snug text-fg-muted">{t(`stats.${tile.key}`)}</span>
          </span>
        </div>
      ))}
    </section>
  );
}
