import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { VIDEO_PROGRESS_STATES as STATE } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  dictationAverage,
  type RosterStanding,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { Bell, CircleCheck, Clock3, Ear } from "@/ui/icons/lucide";
import { PANEL_CLASS, REMINDED_STATUSES } from "./videoLessonDetail.constants";

/** Where the class stands on one assignment, before anybody reads a row. */
export function AssignmentTiles({ rows }: { rows: readonly RosterStanding[] }) {
  const t = useTranslations("videoLessons.detail.tiles");
  const averages = rows.flatMap((row) => dictationAverage(row.progress) ?? []);
  const average = averages.length
    ? Math.round(averages.reduce((sum, value) => sum + value, 0) / averages.length)
    : undefined;
  const reminded = rows.filter((row) => REMINDED_STATUSES.has(row.status)).length;
  const tiles = [
    {
      key: "completed",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: `${rows.filter((row) => row.state === STATE.COMPLETED).length}/${rows.length}`,
    },
    {
      key: "working",
      icon: Clock3,
      tone: "bg-info-subtle",
      value: String(
        rows.filter((row) => row.state === STATE.STARTED && !REMINDED_STATUSES.has(row.status)).length,
      ),
    },
    {
      key: "remind",
      icon: Bell,
      tone: reminded ? "bg-warning-subtle" : "bg-surface-sunken",
      value: String(reminded),
    },
    {
      key: "dictation",
      icon: Ear,
      tone: "bg-surface-sunken",
      value: average === undefined ? t("none") : `${average}%`,
    },
  ] as const;
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.key} className={`${PANEL_CLASS} flex items-center gap-3 p-3 sm:p-4`}>
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tile.tone}`}>
            <Icon icon={tile.icon} size="md" color="primary" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="mt-1 text-xs text-fg-muted">{t(tile.key)}</dt>
            <dd className="text-2xl leading-none font-semibold">{tile.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
