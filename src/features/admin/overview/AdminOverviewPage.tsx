"use client";

import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Link } from "@/i18n/navigation";
import { ACCOUNT_STATES, CAPABILITIES, PREVIEW_NOW } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  ENROLLMENT_STATES,
  PRIVACY_STATES,
  SOURCE_STATES,
  TIME_WINDOWS,
} from "@/entities/adminWorkspace/adminWorkspace.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { WorkspaceScopeFilter } from "../shared/AdminCollection";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminOperations } from "../shared/providers/AdminOperationsProvider";
import { EVENT_STATES, JOB_STATES } from "@/entities/adminOperations/adminOperations.constants";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { QUESTION_STATES } from "@/entities/adminContent/adminContent.constants";
import { datasetRightsApproved } from "@/entities/adminContent/adminContent.preview";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AI_RUN_STATES } from "@/entities/adminAi/adminAi.constants";
import { formatAiCost } from "../ai/adminAi.format";

const OVERVIEW_SOURCE_KEYS = ["identity", "content", "ai", "jobs", "reviews"] as const;

export function AdminOverviewPage() {
  const t = useTranslations("adminAccess");
  const tAi = useTranslations("adminAi");
  const tContent = useTranslations("adminContent");
  const locale = useLocale();
  const preview = useAdminPreview();
  const workspace = useAdminWorkspace();
  const operations = useAdminOperations();
  const ai = useAdminAi();
  const content = useAdminContent();
  const pendingQuestions = content.model.questions.filter(
    (item) => workspace.inScope(item.scope) && item.state === QUESTION_STATES.DRAFT,
  );
  const blockedDatasets = content.model.datasets.filter(
    (item) => workspace.inScope(item.scope) && !datasetRightsApproved(item),
  );
  const aiUsage = ai.model.usage.filter((row) => workspace.inScope(row.scope));
  const aiRuns = ai.model.runs.filter((row) => workspace.inScope(row.scope));
  const deadLetters = operations.model.events.filter(
    (row) => workspace.inScope(row.scope) && row.state === EVENT_STATES.DEAD,
  );
  const activeJobs = operations.model.jobs.filter(
    (row) =>
      workspace.inScope(row.scope) && (row.state === JOB_STATES.QUEUED || row.state === JOB_STATES.RUNNING),
  );
  const [window, setWindow] = useState<string>(TIME_WINDOWS.ALL);
  const users = preview.model.users.filter((row) => workspace.inScope(row.scope));
  const courses = workspace.model.courses.filter((row) => workspace.inScope(row.scope));
  const privacy = workspace.model.privacy.filter((row) => workspace.inScope(row.scope));
  const enrollments = workspace.model.enrollments.filter((row) => workspace.inScope(row.scope));
  const available = workspace.source !== SOURCE_STATES.UNAVAILABLE;
  const cards = [
    {
      key: "users",
      count: users.length,
      capability: CAPABILITIES.USERS_READ,
      href: ADMIN_ROUTES.users,
    },
    {
      key: "courses",
      count: courses.length,
      capability: CAPABILITIES.GOVERNANCE_READ,
      href: ADMIN_PREVIEW_ROUTES.courses,
    },
    {
      key: "suspended",
      count: enrollments.filter((row) => row.state === ENROLLMENT_STATES.SUSPENDED).length,
      capability: CAPABILITIES.GOVERNANCE_READ,
      href: ADMIN_PREVIEW_ROUTES.courses,
    },
    {
      key: "privacy",
      count: privacy.filter((row) => row.state !== PRIVACY_STATES.COMPLETED).length,
      capability: CAPABILITIES.PRIVACY_READ,
      href: ADMIN_PREVIEW_ROUTES.privacy,
    },
  ] as const;
  const pendingPrivacy = privacy.filter(
    (row) =>
      row.state !== PRIVACY_STATES.COMPLETED &&
      (window === TIME_WINDOWS.ALL || row.createdAt.slice(0, 10) === PREVIEW_NOW.slice(0, 10)),
  );
  return (
    <AdminPreviewScreen
      title={t("overview.title")}
      description={t("overview.description")}
      capability={CAPABILITIES.OVERVIEW_READ}
    >
      <div className="flex flex-col gap-6">
        <div className="grid gap-3 md:grid-cols-3">
          <WorkspaceScopeFilter />
          <Selector
            label={t("overview.source")}
            value={workspace.source}
            options={Object.values(SOURCE_STATES).map((value) => ({
              value,
              label: t(`sourceStates.${value}`),
            }))}
            onChange={(value) => {
              const source = Object.values(SOURCE_STATES).find((item) => item === value);
              if (source) {
                workspace.setSource(source);
              }
            }}
          />
          <Selector
            label={t("overview.activityWindow")}
            value={window}
            options={Object.values(TIME_WINDOWS).map((value) => ({
              value,
              label: t(`timeWindows.${value}`),
            }))}
            onChange={setWindow}
          />
        </div>
        <p className="text-xs text-fg-muted">
          {t("overview.asOf", {
            date: formatDateTime(PREVIEW_NOW, locale),
            state: t(`sourceStates.${workspace.source}`),
          })}
        </p>
        {workspace.source !== SOURCE_STATES.CURRENT ? (
          <p role="status" className="rounded-control bg-warning-subtle p-4 text-sm">
            {t(workspace.source === SOURCE_STATES.STALE ? "overview.staleNote" : "overview.unavailableNote")}
          </p>
        ) : null}
        <dl className="grid gap-4 sm:grid-cols-2">
          {preview.can(CAPABILITIES.QUESTIONS_READ) ? (
            <div className="rounded-card border border-border bg-surface p-4">
              <dt className="text-sm text-fg-muted">{tContent("pendingReviews")}</dt>
              <dd className="mt-2 text-2xl font-semibold">
                {available ? (
                  <Link className="text-fg-brand" href={ADMIN_PREVIEW_ROUTES.questions}>
                    {formatNumber(pendingQuestions.length, locale)}
                  </Link>
                ) : (
                  t("workspace.unavailable")
                )}
              </dd>
            </div>
          ) : null}
          {preview.can(CAPABILITIES.DATASETS_READ) ? (
            <div className="rounded-card border border-border bg-surface p-4">
              <dt className="text-sm text-fg-muted">{tContent("blockedSources")}</dt>
              <dd className="mt-2 text-2xl font-semibold">
                {available ? (
                  <Link className="text-fg-brand" href={ADMIN_PREVIEW_ROUTES.datasets}>
                    {formatNumber(blockedDatasets.length, locale)}
                  </Link>
                ) : (
                  t("workspace.unavailable")
                )}
              </dd>
            </div>
          ) : null}
        </dl>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards
            .filter((card) => preview.can(card.capability))
            .map((card) => (
              <div key={card.key} className="rounded-card border border-border bg-surface p-5">
                <dt className="text-sm text-fg-muted">{t(`overview.metrics.${card.key}`)}</dt>
                <dd className="mt-3 text-3xl font-semibold">
                  {available ? (
                    <Link className="text-fg-brand" href={card.href}>
                      {formatNumber(card.count, locale)}
                    </Link>
                  ) : (
                    t("workspace.unavailable")
                  )}
                </dd>
              </div>
            ))}
        </dl>
        <p className="text-xs text-fg-muted">{t("overview.snapshotNote")}</p>
        {preview.can(CAPABILITIES.AI_READ) ? (
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">{tAi("views.usage")}</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-fg-muted">{tAi("fields.confirmedCost")}</dt>
                <dd className="mt-2 text-2xl font-semibold">
                  {available ? (
                    <Link href={ADMIN_PREVIEW_ROUTES.aiUsage} className="text-fg-brand">
                      {formatAiCost(
                        aiUsage.reduce((sum, row) => sum + (row.actualCents ?? 0), 0),
                        locale,
                      )}
                    </Link>
                  ) : (
                    t("workspace.unavailable")
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-fg-muted">{tAi("fields.reservedCost")}</dt>
                <dd className="mt-2 text-2xl font-semibold">
                  {available ? (
                    <Link href={ADMIN_PREVIEW_ROUTES.aiBudgets} className="text-fg-brand">
                      {formatAiCost(
                        aiUsage.reduce((sum, row) => sum + row.reservedCents, 0),
                        locale,
                      )}
                    </Link>
                  ) : (
                    t("workspace.unavailable")
                  )}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-fg-muted">{tAi("costDisclaimer")}</p>
          </section>
        ) : null}
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">{t("overview.attention")}</h2>
            {available ? (
              <ul className="mt-4 divide-y divide-border">
                {preview.can(CAPABILITIES.AI_READ)
                  ? aiRuns
                      .filter((row) => row.state === AI_RUN_STATES.FAILED)
                      .map((row) => (
                        <li key={row.id} className="py-3">
                          <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.aiRun(row.id)}>
                            {row.title} · {tAi("states.failed")}
                          </Link>
                        </li>
                      ))
                  : null}
                {preview.can(CAPABILITIES.OPERATIONS_READ) ? (
                  <>
                    {deadLetters.map((row) => (
                      <li key={row.id} className="py-3">
                        <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.event(row.id)}>
                          {t(`operations.features.${row.feature}`)} · {t("operations.states.dead")}
                        </Link>
                      </li>
                    ))}
                    {activeJobs.map((row) => (
                      <li key={row.id} className="py-3">
                        <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.job(row.id)}>
                          {t(`operations.features.${row.feature}`)} · {t(`operations.states.${row.state}`)}
                        </Link>
                      </li>
                    ))}
                    <li className="py-3">
                      <Link className="text-sm text-fg-brand" href={ADMIN_PREVIEW_ROUTES.health}>
                        {t("operations.views.health")}
                      </Link>
                    </li>
                  </>
                ) : null}
                {preview.can(CAPABILITIES.PRIVACY_READ)
                  ? pendingPrivacy.map((row) => (
                      <li key={row.id} className="py-3">
                        <Link
                          className="text-sm text-fg-brand"
                          href={ADMIN_PREVIEW_ROUTES.privacyRequest(row.id)}
                        >
                          {t(`privacyTypes.${row.kind}`)} · {t(`privacyStates.${row.state}`)}
                        </Link>
                      </li>
                    ))
                  : null}
                {preview.can(CAPABILITIES.USERS_READ)
                  ? users
                      .filter((row) => row.state === ACCOUNT_STATES.INVITED)
                      .map((row) => (
                        <li key={row.id} className="py-3">
                          <Link className="text-sm text-fg-brand" href={ADMIN_ROUTES.user(row.id)}>
                            {row.name} · {t("accountStates.invited")}
                          </Link>
                        </li>
                      ))
                  : null}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-fg-muted">{t("workspace.unavailable")}</p>
            )}
          </section>
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">{t("overview.sourcesTitle")}</h2>
            <dl className="mt-4 divide-y divide-border text-sm">
              {OVERVIEW_SOURCE_KEYS.map((key) => (
                <div key={key} className="flex flex-wrap justify-between gap-2 py-3">
                  <dt>{t(`overview.sources.${key}`)}</dt>
                  <dd className="text-fg-muted">
                    {t(
                      key === "identity" ||
                        key === "content" ||
                        key === "jobs" ||
                        key === "ai" ||
                        key === "reviews"
                        ? `sourceStates.${workspace.source}`
                        : "workspace.unavailable",
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </AdminPreviewScreen>
  );
}
