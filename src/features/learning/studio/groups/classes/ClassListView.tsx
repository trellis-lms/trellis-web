"use client";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { START_GUIDE_ROLES } from "@/entities/instructor/model/startGuide.preview";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FirstUse } from "@/features/learning/shared/onboarding/FirstUse";
import { Icon } from "@astryxdesign/core/Icon";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Link } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ClipboardCheck, MailCheck, Plus, Users } from "@/ui/icons/lucide";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ClassCard } from "./ClassCard";
import { classInsights } from "./classInsights.utils";

const TABS = { ACTIVE: "active", ARCHIVED: "archived" } as const;
const TILE_CLASS = "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4";
const FIRST_STEPS = ["create", "invite", "assign"] as const;
type ClassTab = (typeof TABS)[keyof typeof TABS];

/** The teacher's classes: totals across them, then one card per class. */
export function ClassListView({ groups, onCreate }: { groups: TeachingCohort[]; onCreate: () => void }) {
  const t = useTranslations("teaching.classes"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [tab, setTab] = useState<ClassTab>(TABS.ACTIVE);
  const rows = groups.map((group) => ({
    group,
    insights: classInsights(preview.model, group, preview.classNow),
  }));
  const active = rows.filter((row) => !row.group.personal.archived);
  const archived = rows.filter((row) => row.group.personal.archived);
  const needle = search.trim().toLocaleLowerCase();
  const visible = (tab === TABS.ACTIVE ? active : archived).filter((row) =>
    `${row.group.name} ${row.group.personal.description}`.toLocaleLowerCase().includes(needle),
  );
  const totals = [
    {
      key: "students",
      icon: Users,
      tone: "bg-info-subtle",
      // Someone in two classes is one student, as on the home and students pages.
      value: new Set(active.flatMap((r) => r.group.members.map((member) => member.id))).size,
    },
    {
      key: "pending",
      icon: ClipboardCheck,
      tone: "bg-warning-subtle",
      value: active.reduce((s, r) => s + r.insights.pending, 0),
      href: STUDIO_ROUTES.studioExamRounds,
    },
    {
      key: "invites",
      icon: MailCheck,
      tone: "bg-success-subtle",
      value: active.reduce((s, r) => s + r.insights.openInvites, 0),
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("descriptionIntro")}</p>
        </div>
        {groups.length ? (
          <span id={TOUR_TARGETS.CLASS}>
            <Button
              variant="primary"
              icon={<Icon icon={Plus} size="sm" />}
              label={t("create")}
              onClick={onCreate}
            />
          </span>
        ) : null}
      </header>

      {groups.length ? (
        <>
          <section aria-label={t("totalsLabel")} className="grid gap-3 sm:grid-cols-3">
            {totals.map((item) => {
              const body = (
                <>
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-control ${item.tone}`}
                  >
                    <Icon icon={item.icon} size="md" color="primary" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-2xl leading-none font-semibold">{item.value}</span>
                    <span className="mt-1 block text-xs text-fg-muted">{t(`totals.${item.key}`)}</span>
                  </span>
                </>
              );
              return "href" in item ? (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`${TILE_CLASS} transition-colors duration-fast hover:border-border-strong`}
                >
                  {body}
                </Link>
              ) : (
                <div key={item.key} className={TILE_CLASS}>
                  {body}
                </div>
              );
            })}
          </section>

          <div className="flex flex-col gap-4">
            <TabList
              value={tab}
              onChange={(value) => setTab(value === TABS.ARCHIVED ? TABS.ARCHIVED : TABS.ACTIVE)}
              hasDivider
            >
              <Tab value={TABS.ACTIVE} label={t("tabs.active", { count: active.length })} />
              <Tab value={TABS.ARCHIVED} label={t("tabs.archived", { count: archived.length })} />
            </TabList>
            <TextInput label={t("search")} value={search} onChange={setSearch} />
          </div>

          {visible.length ? (
            <PagedList key={`${tab}:${needle}`} items={visible} pageSize={LIST_PAGE_SIZES.CARDS}>
              {(pageRows) => (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {pageRows.map((row) => (
                    <li key={row.group.id} className="min-w-0">
                      <ClassCard group={row.group} insights={row.insights} />
                    </li>
                  ))}
                </ul>
              )}
            </PagedList>
          ) : (
            <EmptyState title={t("noMatches")} description={t("noMatchesNote")} />
          )}
        </>
      ) : (
        <FirstUse
          title={t("emptyTitle")}
          description={t("emptyNote")}
          action={
            <span className="flex flex-wrap justify-center gap-2">
              <span id={TOUR_TARGETS.CLASS}>
                <Button
                  variant="primary"
                  icon={<Icon icon={Plus} size="sm" />}
                  label={t("create")}
                  onClick={onCreate}
                />
              </span>
              <TourLink role={START_GUIDE_ROLES.TEACHER} stepId={TOUR_STEP_IDS.CLASS} />
            </span>
          }
          steps={FIRST_STEPS.map((step) => ({
            key: step,
            title: t(`firstSteps.${step}.title`),
            note: t(`firstSteps.${step}.note`),
          }))}
        />
      )}
    </div>
  );
}
