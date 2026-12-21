"use client";

import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Table, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, ROW_ID_KEY } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleUser } from "@/entities/identityAdmin/identityAdmin.preview";
import {
  ENROLLMENT_STATES,
  WORKSPACE_ACTIONS,
  WORKSPACE_VIEWS,
} from "@/entities/adminWorkspace/adminWorkspace.constants";
import type {
  Cohort,
  Enrollment,
  WorkspaceCommand,
  WorkspaceView,
} from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { WorkspaceActionDialog } from "../shared/WorkspaceActionDialog";
import { TrailName } from "@/shared/navigation/TrailName";

export function AdminGovernanceDetail({ view, resourceId }: { view: WorkspaceView; resourceId: string }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model, inScope } = useAdminWorkspace();
  const preview = useAdminPreview();
  const [action, setAction] = useState<WorkspaceCommand | null>(null);
  const organization =
    view === WORKSPACE_VIEWS.ORGANIZATIONS
      ? model.organizations.find((row) => row.id === resourceId && inScope(row.scope))
      : undefined;
  const cohort =
    view === WORKSPACE_VIEWS.COHORTS
      ? model.cohorts.find((row) => row.id === resourceId && inScope(row.scope))
      : undefined;
  const course =
    view === WORKSPACE_VIEWS.COURSES
      ? model.courses.find((row) => row.id === resourceId && inScope(row.scope))
      : undefined;
  const exists = organization ?? cohort ?? course;
  const cohorts = model.cohorts.filter(
    (row) =>
      inScope(row.scope) &&
      (organization
        ? row.organizationId === organization.id
        : course
          ? row.courseId === course.id
          : row.id === cohort?.id),
  );
  const userLabel = (id: string) =>
    preview.model.users.find((row) => row.id === id && visibleUser(row, preview.persona))?.name ??
    t("workspace.restricted");
  const enrollmentRows = model.enrollments.filter(
    (row) =>
      inScope(row.scope) &&
      (course ? row.courseId === course.id : cohorts.some((item) => item.id === row.cohortId)),
  );
  const enrollmentColumns: TableColumn<Enrollment>[] = [
    {
      key: "userId",
      header: t("fields.user"),
      width: proportional(2),
      renderCell: (row) => (
        <Link href={ADMIN_ROUTES.user(row.userId)} className="text-fg-brand">
          {userLabel(row.userId)}
        </Link>
      ),
    },
    {
      key: "state",
      header: t("workspace.entitlement"),
      width: proportional(1),
      renderCell: (row) => t(`enrollmentStates.${row.state}`),
    },
    {
      key: "attempts",
      header: t("workspace.attempts"),
      width: proportional(1),
      renderCell: (row) => formatNumber(row.attempts, locale),
    },
    {
      key: "pinnedVersion",
      header: t("workspace.pinned"),
      width: proportional(1),
      renderCell: (row) => formatNumber(row.pinnedVersion, locale),
    },
    {
      key: "id",
      header: t("fields.actions"),
      width: proportional(2),
      renderCell: (row) =>
        preview.can(CAPABILITIES.GOVERNANCE_WRITE) ? (
          <Button
            size="sm"
            variant={row.state === ENROLLMENT_STATES.ACTIVE ? "destructive" : "secondary"}
            label={t(
              row.state === ENROLLMENT_STATES.ACTIVE
                ? "workspaceActions.suspendEnrollment"
                : "workspaceActions.restoreEnrollment",
            )}
            onClick={() =>
              setAction({
                kind:
                  row.state === ENROLLMENT_STATES.ACTIVE
                    ? WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT
                    : WORKSPACE_ACTIONS.RESTORE_ENROLLMENT,
                target: row.id,
                scope: row.scope,
                reason: "",
              })
            }
          />
        ) : null,
    },
  ];
  const cohortColumns: TableColumn<Cohort>[] = [
    {
      key: "name",
      header: t("workspace.cohort"),
      width: proportional(2),
      renderCell: (row) => (
        <Link className="text-fg-brand" href={ADMIN_PREVIEW_ROUTES.cohort(row.id)}>
          {row.name}
        </Link>
      ),
    },
    {
      key: "courseId",
      header: t("workspace.course"),
      width: proportional(2),
      renderCell: (row) => (
        <Link href={ADMIN_PREVIEW_ROUTES.course(row.courseId)}>
          {model.courses.find((item) => item.id === row.courseId)?.title}
        </Link>
      ),
    },
    {
      key: "instructorId",
      header: t("workspace.instructor"),
      width: proportional(1),
      renderCell: (row) => userLabel(row.instructorId),
    },
    {
      key: "memberIds",
      header: t("workspace.members"),
      width: proportional(1),
      renderCell: (row) => formatNumber(row.memberIds.length, locale),
    },
  ];

  return (
    <>
      <AdminPreviewScreen
        title={course?.title ?? organization?.name ?? cohort?.name ?? t("workspace.detail")}
        description={exists ? t("form.scopeSummary", { scope: t(`scopes.${exists.scope}`) }) : undefined}
        capability={CAPABILITIES.GOVERNANCE_READ}
        missing={!exists}
      >
        {exists ? (
          <div className="flex flex-col gap-6">
            <TrailName name={course?.title ?? organization?.name ?? cohort?.name ?? t("workspace.detail")} />
            <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">
              {t("workspace.lifecycleNote")}
            </p>
            {course ? (
              <dl className="grid grid-cols-2 gap-4 rounded-card border border-border bg-surface p-5">
                <div>
                  <dt className="text-xs text-fg-muted">{t("fields.state")}</dt>
                  <dd className="mt-2 text-sm">
                    {t(course.published ? "workspace.published" : "workspace.draft")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-fg-muted">{t("workspace.version")}</dt>
                  <dd className="mt-2 text-sm">{formatNumber(course.version, locale)}</dd>
                </div>
              </dl>
            ) : null}
            <section className="flex flex-col gap-4">
              <h2 className="text-base font-semibold">{t("workspace.cohortAssignments")}</h2>
              {cohorts.length ? (
                <div className="rounded-control border border-border bg-surface">
                  <Table data={cohorts} columns={cohortColumns} idKey={ROW_ID_KEY} />
                </div>
              ) : (
                <EmptyState title={t("states.empty")} description={t("workspace.noCohort")} />
              )}
            </section>
            {cohort ? (
              <section className="flex flex-col gap-4">
                <h2 className="text-base font-semibold">{t("workspace.members")}</h2>
                <ul className="divide-y divide-border rounded-control border border-border bg-surface">
                  {cohort.memberIds.map((id) => (
                    <li key={id} className="p-4 text-sm">
                      <Link href={ADMIN_ROUTES.user(id)} className="text-fg-brand">
                        {userLabel(id)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="flex flex-col gap-4">
              <h2 className="text-base font-semibold">{t("workspace.enrollments")}</h2>
              {enrollmentRows.length ? (
                <div className="rounded-control border border-border bg-surface">
                  <Table data={enrollmentRows} columns={enrollmentColumns} idKey={ROW_ID_KEY} />
                </div>
              ) : (
                <EmptyState title={t("states.empty")} description={t("workspace.noEnrollment")} />
              )}
            </section>
          </div>
        ) : null}
      </AdminPreviewScreen>
      {action ? <WorkspaceActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
