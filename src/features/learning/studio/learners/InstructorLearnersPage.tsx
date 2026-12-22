"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FirstUse } from "@/features/learning/shared/onboarding/FirstUse";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  LEARNER_STATES as S,
  MANAGEMENT_FILTER_ALL as ALL,
} from "@/entities/instructor/learners/learnerManagement.constants";
import { listClassStudents } from "@/entities/instructor/learners/learnerManagement.selectors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { CircleCheck, Pause, Users } from "@/ui/icons/lucide";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";

const TILE_CLASS = "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4";
// Avatar, identity, status, progress, action. Below `sm` the last three stack under the identity.
const ROW_GRID =
  "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto_minmax(8rem,12rem)_auto] sm:gap-x-4";

const FIRST_STEPS = ["class", "invite", "follow"] as const;

/** Every student in the classes the teacher owns, one row each, with the class they sit in. */
export function InstructorLearnersPage() {
  const t = useTranslations("instructor.management"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState<string>(ALL),
    [classId, setClassId] = useState(ALL);
  const own = listClassStudents(preview.model, preview.persona);
  const classes = preview.model.teachingCohorts.filter((group) =>
    own.some((row) => row.classes.some((item) => item.id === group.id)),
  );
  const needle = search.trim().toLocaleLowerCase();
  const rows = own
    .filter(
      (row) =>
        (filter === ALL || row.state === filter) &&
        (classId === ALL || row.classes.some((item) => item.id === classId)) &&
        `${row.name} ${row.email}`.toLocaleLowerCase().includes(needle),
    )
    .map((row) => ({ row, className: row.classes.map((item) => item.name).join(", ") }));
  const totals = [
    { key: "total", icon: Users, tone: "bg-info-subtle", value: own.length },
    {
      key: S.ACTIVE,
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: own.filter((row) => row.state === S.ACTIVE).length,
    },
    {
      key: S.SUSPENDED,
      icon: Pause,
      tone: "bg-warning-subtle",
      value: own.filter((row) => row.state === S.SUSPENDED).length,
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
        </div>
        <Button size="sm" variant="secondary" label={t("activity")} href={STUDIO_ROUTES.studioActivity} />
      </header>

      {own.length ? (
        <>
          <section aria-label={t("totalsLabel")} className="grid gap-3 sm:grid-cols-3">
            {totals.map((item) => (
              <div key={item.key} className={TILE_CLASS}>
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-control ${item.tone}`}
                >
                  <Icon icon={item.icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">{item.value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`totals.${item.key}`)}</span>
                </span>
              </div>
            ))}
          </section>

          <div className="grid gap-3 md:grid-cols-3">
            <TextInput label={t("search")} value={search} onChange={setSearch} />
            <Selector
              label={t("state")}
              value={filter}
              options={[
                { value: ALL, label: t("all") },
                ...Object.values(S).map((value) => ({ value, label: t(`states.${value}`) })),
              ]}
              onChange={setFilter}
            />
            <Selector
              label={t("group")}
              value={classId}
              options={[
                { value: ALL, label: t("all") },
                ...classes.map((group) => ({ value: group.id, label: group.name })),
              ]}
              onChange={setClassId}
            />
          </div>

          {rows.length ? (
            <ul className="flex flex-col gap-3">
              {rows.map(({ row, className }) => (
                <li key={row.id} className={`${ROW_GRID} rounded-card border border-border bg-surface p-4`}>
                  <Avatar name={row.name} size="md" />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{row.name}</h2>
                    <p className="mt-1 truncate text-xs text-fg-muted">{row.email}</p>
                    <p className="mt-1 truncate text-xs text-fg-muted">{className}</p>
                  </div>
                  <div className="col-start-2 sm:col-start-auto">
                    <Badge
                      variant={row.state === S.ACTIVE ? "success" : "warning"}
                      label={t(`states.${row.state}`)}
                    />
                  </div>
                  <div className="col-start-2 min-w-0 sm:col-start-auto">
                    <ProgressBar label={t("progress")} value={row.progress} />
                  </div>
                  <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      label={t("profile")}
                      href={STUDIO_ROUTES.studioLearner(row.id)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("empty")} description={t("emptyNote")} />
          )}
        </>
      ) : (
        <FirstUse
          title={t("firstUse.title")}
          description={t("firstUse.note")}
          action={
            <Button variant="primary" label={t("firstUse.action")} href={STUDIO_ROUTES.studioCohorts} />
          }
          steps={FIRST_STEPS.map((step) => ({
            key: step,
            title: t(`firstUse.steps.${step}.title`),
            note: t(`firstUse.steps.${step}.note`),
          }))}
        />
      )}
    </div>
  );
}
