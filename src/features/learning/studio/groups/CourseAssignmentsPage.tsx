"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort, assignmentDueAt } from "@/entities/instructor/groups/teachingGroups.preview";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import {
  NEW_ASSIGNMENT_KEY,
  TEACHING_ZONE,
  TEACHING_IANA_ZONE,
  TEACHING_ASSIGNMENT_STATES,
} from "@/entities/instructor/groups/teachingGroups.constants";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const AssignmentDialog = dynamic(() =>
  import("./CourseAssignmentDialog").then((module) => module.CourseAssignmentDialog),
);
export function CourseAssignmentsPage() {
  const t = useTranslations("instructor.groups");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const [active, setActive] = useState<string | null>(null);
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const writable = instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.COURSE_ASSIGN);
  const records = preview.model.courseAssignments.filter((item) =>
    groups.some((group) => group.id === item.cohortId),
  );
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("assignments")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{t("assignmentNote")}</p>
        </div>
        {writable && groups.length ? (
          <Button
            size="sm"
            variant="primary"
            label={t("newAssignment")}
            onClick={() => setActive(NEW_ASSIGNMENT_KEY)}
          />
        ) : null}
      </header>
      <Button size="sm" variant="secondary" href={STUDIO_ROUTES.studioCohorts} label={t("title")} />
      {records.length ? (
        <ul className="space-y-3">
          {records.map((item) => {
            const course = preview.model.courses.find((record) => record.course.slug === item.courseSlug);
            return (
              <li key={item.id} className="rounded-card border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-semibold">{course?.course.title}</h2>
                  <Badge
                    variant={item.state === TEACHING_ASSIGNMENT_STATES.ASSIGNED ? "success" : "info"}
                    label={t(`states.${item.state}`)}
                  />
                </div>
                <p className="mt-2 text-sm">
                  {groups.find((group) => group.id === item.cohortId)?.name} ·{" "}
                  {t("version", {
                    number:
                      course?.versioning.history.find((version) => version.id === item.versionId)?.number ??
                      0,
                  })}
                </p>
                <p className="mt-2 text-xs text-fg-muted">
                  {t("dueValue", {
                    date: formatDateTime(
                      assignmentDueAt(item.dueLocal) ?? item.at,
                      locale,
                      undefined,
                      TEACHING_IANA_ZONE,
                    ),
                    zone: TEACHING_ZONE,
                  })}
                </p>
                <p className="mt-2 text-xs text-fg-muted">
                  {t(`notifications.${item.notification ?? "none"}`)}
                </p>
                <Button
                  className="mt-3"
                  size="sm"
                  variant="secondary"
                  label={t("review")}
                  onClick={() => setActive(item.id)}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title={t("emptyAssignments")} description={t("emptyNote")} />
      )}{" "}
      {active ? (
        <AssignmentDialog
          key={active}
          assignmentKey={active}
          onClose={() => setActive(null)}
          onOpenExisting={setActive}
        />
      ) : null}
    </div>
  );
}
