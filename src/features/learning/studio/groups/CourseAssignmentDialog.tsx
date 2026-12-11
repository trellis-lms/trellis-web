"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort, assignmentDueAt } from "@/entities/instructor/groups/teachingGroups.preview";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import {
  TEACHING_ACTIONS,
  TEACHING_ERRORS,
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_DEFAULT_DUE,
  TEACHING_ZONE,
  TEACHING_IANA_ZONE,
  NEW_ASSIGNMENT_KEY,
} from "@/entities/instructor/groups/teachingGroups.constants";
import { COURSE_VERSION_STATES } from "@/entities/instructor/courses/courseVersion.constants";
import type { AssignmentInput } from "@/entities/instructor/groups/teachingGroups.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function CourseAssignmentDialog({
  assignmentKey,
  onClose,
  onOpenExisting,
}: {
  assignmentKey: string;
  onClose: () => void;
  onOpenExisting: (id: string) => void;
}) {
  const t = useTranslations("instructor.groups");
  const tRoot = useTranslations("instructor");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const [error, setError] = useState<InstructorError | null>(null);
  const [existing, setExisting] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const record = preview.model.courseAssignments.find(
    (item) => item.id === assignmentKey && groups.some((group) => group.id === item.cohortId),
  );
  const first = groups[0];
  const courses = preview.model.courses.filter(
    (item) => preview.canRead(item) && item.scope === first?.scope,
  );
  const firstCourse =
    courses.find(
      (item) =>
        !preview.model.courseAssignments.some(
          (assignment) => assignment.cohortId === first?.id && assignment.courseSlug === item.course.slug,
        ),
    ) ?? courses[0];
  const input: AssignmentInput = preview.assignmentDrafts[assignmentKey] ?? {
    cohortId: record?.cohortId ?? first?.id ?? "",
    courseSlug: record?.courseSlug ?? firstCourse?.course.slug ?? "",
    versionId:
      record?.versionId ??
      firstCourse?.versioning.history.find((version) => version.state === COURSE_VERSION_STATES.PUBLISHED)
        ?.id ??
      "",
    dueLocal: record?.dueLocal ?? TEACHING_DEFAULT_DUE,
    exceptions: record?.exceptions ?? [],
    reason: record?.reason ?? "",
    assignmentId: record?.id ?? "",
    expectedRevision: record?.revision ?? 0,
    expectedMembershipRevision:
      groups.find((item) => item.id === record?.cohortId)?.revision ?? first?.revision ?? 0,
    creationKey: `course-assignment-${preview.model.assignmentSequence}`,
  };
  const group = groups.find((item) => item.id === input.cohortId);
  const course = preview.model.courses.find(
    (item) => item.course.slug === input.courseSlug && preview.canRead(item) && item.scope === group?.scope,
  );
  const readonly =
    record?.state === TEACHING_ASSIGNMENT_STATES.ASSIGNED ||
    !instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.COURSE_ASSIGN);
  const change = (value: Partial<AssignmentInput>) => {
    preview.updateAssignmentDraft(assignmentKey, { ...input, ...value });
    setConfirmed(false);
  };
  const due = assignmentDueAt(input.dueLocal);
  const apply = (kind: (typeof TEACHING_ACTIONS)[keyof typeof TEACHING_ACTIONS]) => {
    const result = preview.applyTeaching(
      { kind, input, confirmed, notificationFailed: preview.notificationFailed },
      preview.generation,
    );
    if (!result.ok) {
      setError(result.error);
      setReviewed(false);
      setExisting(result.existingId ?? null);
    } else onClose();
  };
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t("review")}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5">
        {!first || (assignmentKey !== NEW_ASSIGNMENT_KEY && !record) ? (
          <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
        ) : (
          <>
            <p className="text-sm text-fg-muted">{t("assignmentNote")}</p>
            <Selector
              label={t("group")}
              value={input.cohortId}
              options={groups.map((item) => ({ value: item.id, label: item.name }))}
              isReadOnly={readonly || Boolean(record)}
              onChange={(cohortId) =>
                change({
                  cohortId,
                  expectedMembershipRevision: groups.find((item) => item.id === cohortId)?.revision ?? 0,
                  courseSlug: "",
                  versionId: "",
                  exceptions: [],
                })
              }
            />
            <Selector
              label={t("course")}
              value={input.courseSlug}
              options={preview.model.courses
                .filter((item) => preview.canRead(item) && item.scope === group?.scope)
                .map((item) => ({ value: item.course.slug, label: item.course.title }))}
              isReadOnly={readonly}
              onChange={(courseSlug) =>
                change({
                  courseSlug,
                  versionId:
                    preview.model.courses
                      .find((item) => item.course.slug === courseSlug)
                      ?.versioning.history.find(
                        (version) => version.state === COURSE_VERSION_STATES.PUBLISHED,
                      )?.id ?? "",
                })
              }
            />
            <Selector
              label={t("publishedVersion")}
              value={input.versionId}
              options={(course?.versioning.history ?? [])
                .filter((item) => item.state === COURSE_VERSION_STATES.PUBLISHED)
                .map((item) => ({ value: item.id, label: t("version", { number: item.number }) }))}
              isReadOnly={readonly}
              onChange={(versionId) => change({ versionId })}
            />
            <TextInput
              label={t("due")}
              description={t("dueHint", { zone: TEACHING_ZONE })}
              value={input.dueLocal}
              onChange={(dueLocal) => change({ dueLocal })}
              isReadOnly={readonly}
            />
            {due ? (
              <p className="text-xs text-fg-muted">
                {t("dueValue", {
                  date: formatDateTime(due, locale, undefined, TEACHING_IANA_ZONE),
                  zone: TEACHING_ZONE,
                })}
              </p>
            ) : null}
            <TextArea
              label={t("reason")}
              value={input.reason}
              onChange={(reason) => change({ reason })}
              rows={2}
              isReadOnly={readonly}
            />
            <section className="rounded-control border border-border p-3">
              <h2 className="text-sm font-semibold">{t("members", { count: group?.members.length ?? 0 })}</h2>
              <p className="mt-2 text-xs text-fg-muted">{t("exceptionsNote")}</p>
              <ul className="mt-3 space-y-3">
                {group?.members.map((member) => {
                  const exception = input.exceptions.find((item) => item.memberId === member.id);
                  return (
                    <li key={member.id}>
                      <CheckboxInput
                        size="sm"
                        value={Boolean(exception)}
                        label={t("override", { name: member.name })}
                        isReadOnly={readonly}
                        onChange={(value) =>
                          change({
                            exceptions: value
                              ? [
                                  ...input.exceptions,
                                  { memberId: member.id, dueLocal: input.dueLocal, reason: "" },
                                ]
                              : input.exceptions.filter((item) => item.memberId !== member.id),
                          })
                        }
                      />
                      {exception ? (
                        <div className="mt-2 flex flex-col gap-2">
                          <TextInput
                            size="sm"
                            label={t("dueFor", { name: member.name })}
                            value={exception.dueLocal}
                            isReadOnly={readonly}
                            onChange={(dueLocal) =>
                              change({
                                exceptions: input.exceptions.map((item) =>
                                  item === exception ? { ...item, dueLocal } : item,
                                ),
                              })
                            }
                          />
                          <TextInput
                            size="sm"
                            label={t("exceptionReason")}
                            value={exception.reason}
                            isReadOnly={readonly}
                            onChange={(reason) =>
                              change({
                                exceptions: input.exceptions.map((item) =>
                                  item === exception ? { ...item, reason } : item,
                                ),
                              })
                            }
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {input.exceptions
                .filter((exception) => !group?.members.some((member) => member.id === exception.memberId))
                .map((exception) => (
                  <div key={exception.memberId} className="mt-3 rounded-control bg-warning-subtle p-3">
                    <p className="text-xs">{t("departedException")}</p>
                    {!readonly ? (
                      <Button
                        className="mt-2"
                        variant="secondary"
                        size="sm"
                        label={t("removeException")}
                        onClick={() =>
                          change({ exceptions: input.exceptions.filter((item) => item !== exception) })
                        }
                      />
                    ) : null}
                  </div>
                ))}
            </section>
            {record ? (
              <p className="rounded-control bg-info-subtle p-3 text-xs">
                {t(`notifications.${record.notification ?? "none"}`)}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-danger">
                {tRoot(`errors.${error}`)}
              </p>
            ) : null}
            {existing ? (
              <Button
                variant="secondary"
                label={t("openExisting")}
                onClick={() => onOpenExisting(existing)}
              />
            ) : null}
            {error === TEACHING_ERRORS.STALE || error === INSTRUCTOR_ERRORS.CONFLICT ? (
              <CheckboxInput
                size="sm"
                label={t("reviewMembers")}
                value={reviewed}
                onChange={(value) => {
                  setReviewed(value);
                  if (value) {
                    change({
                      expectedMembershipRevision: group?.revision ?? 0,
                      expectedRevision: record?.revision ?? 0,
                    });
                    setError(null);
                  }
                }}
              />
            ) : null}
            {!readonly ? (
              <>
                <CheckboxInput size="sm" label={t("confirm")} value={confirmed} onChange={setConfirmed} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    variant="secondary"
                    label={t("saveDraft")}
                    onClick={() => apply(TEACHING_ACTIONS.SAVE)}
                  />
                  <Button
                    variant="primary"
                    label={t("assign")}
                    isDisabled={
                      !confirmed ||
                      Boolean(
                        error && (error === TEACHING_ERRORS.STALE || error === INSTRUCTOR_ERRORS.CONFLICT),
                      )
                    }
                    onClick={() => apply(TEACHING_ACTIONS.ASSIGN)}
                  />
                </div>
              </>
            ) : null}
            <Button variant="ghost" label={tRoot("cancel")} onClick={onClose} />
          </>
        )}
      </div>
    </Dialog>
  );
}
