"use client";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { GRADE_SCALE } from "@/entities/learning/assessment/scoring.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { tileTone } from "@/features/learning/shared/tileTone";
import type { StudentClass } from "./studentClasses.utils";

const AVATAR_STACK = 4;

/** One class on the student's list: the teacher, what is due next, and how the student is doing there. */
export function StudentClassCard({ item }: { item: StudentClass }) {
  const t = useTranslations("learnerClasses"),
    locale = useLocale() as Locale;
  const linkBack = useReturnLink();
  const { group, figures, next } = item;
  const shown = group.members.slice(0, AVATAR_STACK);
  const stats = [
    { key: "rounds", value: String(item.rounds.length), tone: "" },
    { key: "toDo", value: String(figures.toDo), tone: figures.toDo ? "text-fg-brand" : "" },
    {
      key: "average",
      value: figures.average === null ? "—" : t("gradeValue", { score: figures.average }),
      tone: figures.average === null ? "text-fg-muted" : scoreTone(figures.average, GRADE_SCALE),
    },
  ] as const;
  return (
    <Link
      href={linkBack(LEARNING_ROUTES.classDetail(group.id))}
      className="group flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex size-11 shrink-0 items-center justify-center rounded-control text-sm font-semibold ${tileTone(group.id)}`}
        >
          {group.name.slice(0, 2).toLocaleUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words group-hover:underline">{group.name}</span>
          <span className="mt-1 block text-xs text-fg-muted">
            {t("card.teacher", { name: group.instructorName })} ·{" "}
            {t("card.members", { count: group.members.length })}
          </span>
        </span>
      </span>

      <span className="flex flex-wrap gap-2">
        {figures.toDo ? <Badge variant="info" label={t("card.toDoBadge", { count: figures.toDo })} /> : null}
        {figures.waiting ? <Badge variant="warning" label={t("stats.waiting")} /> : null}
        {group.personal.archived ? <Badge variant="neutral" label={t("list.archived")} /> : null}
      </span>

      <span className="grid grid-cols-3 gap-2 rounded-control bg-surface-sunken p-3 text-center">
        {stats.map((stat) => (
          <span key={stat.key} className="min-w-0">
            <span className={`block text-lg leading-tight font-semibold ${stat.tone}`}>{stat.value}</span>
            <span className="block text-xs leading-snug text-fg-muted">{t(`stats.${stat.key}`)}</span>
          </span>
        ))}
      </span>

      <span className="mt-auto flex flex-col gap-3">
        <span className="text-xs break-words text-fg-muted">
          {next
            ? next.dueAt
              ? t("card.nextDue", { name: next.name, date: formatDateTime(next.dueAt, locale) })
              : t("card.nextOpen", { name: next.name })
            : t("card.nothingDue")}
        </span>
        <span className="flex items-center gap-1">
          {shown.map((member) => (
            <Avatar key={member.id} name={member.name} size="sm" />
          ))}
          {group.members.length > shown.length ? (
            <span className="px-1 text-xs text-fg-muted">
              {t("card.more", { count: group.members.length - shown.length })}
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  );
}
