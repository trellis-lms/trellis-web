"use client";
import { GUIDE_ROLES } from "@/entities/guides/guides.constants";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useDeferredValue, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CLASS_ERROR_MESSAGES } from "@/entities/classes/classes.constants";
import { useClasses } from "@/entities/classes/classes.queries";
import type { ClassListItem, ClassTotals } from "@/entities/classes/classes.types";
import { FirstUse } from "@/features/learning/shared/onboarding/FirstUse";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { GraduationCap, MailCheck, Plus, Users } from "@/ui/icons/lucide";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

const TABS = { ACTIVE: "active", ARCHIVED: "archived" } as const;
type ClassTab = (typeof TABS)[keyof typeof TABS];
const FIRST_STEPS = ["create", "invite"] as const;
const SKELETON_CARDS = 3;
const TILE_CLASS = "flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4";

/** The teacher's classes on the server: totals, a tab per state, a name search and a card per class. */
export function LiveClassList({ onCreate }: { onCreate: () => void }) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations();
  const [tab, setTab] = useState<ClassTab>(TABS.ACTIVE),
    [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());
  const params = { archived: tab === TABS.ARCHIVED, q: query || undefined };
  const classes = useClasses(params);
  const pager = useCursorPages(classes, params);
  const items = pager.items ?? [];
  const totals = classes.data?.pages[0]?.totals;
  const isFirstUse =
    classes.isSuccess && !query && tab === TABS.ACTIVE && !items.length && !totals?.activeClasses;
  const create = (
    <span id={TOUR_TARGETS.CLASS}>
      <Button
        variant="primary"
        icon={<Icon icon={Plus} size="sm" />}
        label={t("create")}
        onClick={onCreate}
      />
    </span>
  );

  if (classes.isError && !classes.data)
    return (
      <ErrorState
        title={t("live.loadFailed")}
        description={getApiErrorMessage(classes.error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES })}
        retryLabel={t("live.retry")}
        onRetry={() => void classes.refetch()}
      />
    );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("live.intro")}</p>
        </div>
        {isFirstUse ? null : create}
      </header>

      {classes.isPending ? (
        <div
          role="status"
          aria-label={t("live.loading")}
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: SKELETON_CARDS }, (_, slot) => (
            <Skeleton key={slot} height={112} />
          ))}
        </div>
      ) : isFirstUse ? (
        <FirstUse
          title={t("emptyTitle")}
          description={t("live.emptyNote")}
          action={
            <span className="flex flex-wrap items-center justify-center gap-2">
              {create}
              <TourLink role={GUIDE_ROLES.TEACHER} stepId={TOUR_STEP_IDS.CLASS} />
            </span>
          }
          steps={FIRST_STEPS.map((step) => ({
            key: step,
            title: t(`firstSteps.${step}.title`),
            note: t(`live.firstSteps.${step}`),
          }))}
        />
      ) : (
        <>
          {totals ? <Totals totals={totals} /> : null}
          <div className="flex flex-col gap-4">
            <TabList
              value={tab}
              onChange={(value) => setTab(value === TABS.ARCHIVED ? TABS.ARCHIVED : TABS.ACTIVE)}
              hasDivider
            >
              <Tab value={TABS.ACTIVE} label={t("tabs.active", { count: totals?.activeClasses ?? 0 })} />
              <Tab value={TABS.ARCHIVED} label={t("live.archivedTab")} />
            </TabList>
            <TextInput label={t("live.search")} value={search} onChange={setSearch} hasClear />
          </div>
          {classes.isError ? (
            <p role="alert" className="text-sm text-danger">
              {getApiErrorMessage(classes.error, tRoot, { codeMessages: CLASS_ERROR_MESSAGES })}
            </p>
          ) : null}
          {items.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy={classes.isFetching}>
              {items.map((item) => (
                <li key={item.id} className="min-w-0">
                  <ClassCard item={item} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title={query ? t("noMatches") : t(tab === TABS.ARCHIVED ? "live.noArchived" : "live.noActive")}
              description={query ? t("noMatchesNote") : undefined}
            />
          )}
          <CursorPager pager={pager} />
        </>
      )}
    </div>
  );
}

function Totals({ totals }: { totals: ClassTotals }) {
  const t = useTranslations("teaching.classes");
  const tiles = [
    {
      key: "classes",
      label: t("live.totals.classes"),
      icon: GraduationCap,
      tone: "bg-info-subtle",
      value: totals.activeClasses,
    },
    {
      key: "students",
      label: t("totals.students"),
      icon: Users,
      tone: "bg-warning-subtle",
      value: totals.students,
    },
    {
      key: "invites",
      label: t("totals.invites"),
      icon: MailCheck,
      tone: "bg-success-subtle",
      value: totals.openInvites,
    },
  ];
  return (
    <section aria-label={t("totalsLabel")} className="grid gap-3 sm:grid-cols-3">
      {tiles.map((tile) => (
        <div key={tile.key} className={TILE_CLASS}>
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tile.tone}`}>
            <Icon icon={tile.icon} size="md" color="primary" />
          </span>
          <span className="min-w-0">
            <span className="block text-2xl leading-none font-semibold">{tile.value ?? 0}</span>
            <span className="mt-1 block text-xs text-fg-muted">{tile.label}</span>
          </span>
        </div>
      ))}
    </section>
  );
}

function ClassCard({ item }: { item: ClassListItem }) {
  const t = useTranslations("teaching.classes");
  return (
    <Link
      href={STUDIO_ROUTES.studioCohort(item.id)}
      className="group flex h-full min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
    >
      <span className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden
          className={`flex size-11 shrink-0 items-center justify-center rounded-control text-sm font-semibold ${tileTone(item.id)}`}
        >
          {Array.from(item.name).slice(0, 2).join("").toLocaleUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words group-hover:underline">{item.name}</span>
          <span className="mt-1 line-clamp-2 text-xs break-words text-fg-muted">
            {item.description || t("noDescription")}
          </span>
        </span>
      </span>
      <span className="mt-auto flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        {item.archived ? <Badge variant="warning" label={t("archived")} /> : null}
        <span>{t("live.studentCount", { count: item.studentCount ?? 0 })}</span>
        {item.archived ? null : <span>· {t("openInvites", { count: item.openInviteCount ?? 0 })}</span>}
      </span>
    </Link>
  );
}
