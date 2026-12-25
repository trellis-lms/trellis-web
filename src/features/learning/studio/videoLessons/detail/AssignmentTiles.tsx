import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Bell, CircleCheck, Clock3, Ear } from "@/ui/icons/lucide";
import { PANEL_CLASS } from "./videoLessonDetail.constants";

export type AssignmentFigures = {
  completed: number;
  students: number;
  working: number;
  toRemind: number;
  /** Mean dictation score out of 100, or undefined before anybody wrote a sentence. */
  dictation: number | undefined;
};

/** Where the class stands on one assignment, before anybody reads a row. */
export function AssignmentTiles({ figures }: { figures: AssignmentFigures }) {
  const t = useTranslations("videoLessons.detail.tiles");
  const tiles = [
    {
      key: "completed",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: `${figures.completed}/${figures.students}`,
    },
    {
      key: "working",
      icon: Clock3,
      tone: "bg-info-subtle",
      value: String(figures.working),
    },
    {
      key: "remind",
      icon: Bell,
      tone: figures.toRemind ? "bg-warning-subtle" : "bg-surface-sunken",
      value: String(figures.toRemind),
    },
    {
      key: "dictation",
      icon: Ear,
      tone: "bg-surface-sunken",
      value: figures.dictation === undefined ? t("none") : `${Math.round(figures.dictation)}%`,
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
