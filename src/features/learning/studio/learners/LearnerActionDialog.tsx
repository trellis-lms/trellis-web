"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { LEARNER_ACTIONS as A } from "@/entities/instructor/learners/learnerManagement.constants";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import type {
  ManagedLearner,
  LearnerAction,
  LearnerInput,
} from "@/entities/instructor/learners/learnerManagement.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function LearnerActionDialog({
  kind,
  row,
  onClose,
}: {
  kind: LearnerAction;
  row?: ManagedLearner;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.management"),
    tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const courses = preview.model.courses.filter(preview.canRead),
    groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const first = courses[0];
  const [input, setInput] = useState<LearnerInput>({
    name: "",
    email: "",
    courseSlug: first?.course.slug ?? "",
    cohortId: groups.find((item) => item.scope === first?.scope)?.id ?? "",
    versionId: first?.versioning.history[0]?.id ?? "",
  });
  const [reason, setReason] = useState(""),
    [confirmed, setConfirmed] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState<InstructorError | null>(null);
  const busy = useRef(false);
  const course = courses.find((item) => item.course.slug === input.courseSlug);
  const [revision, setRevision] = useState(row?.revision ?? 0);
  async function submit() {
    if (busy.current || !confirmed) return;
    busy.current = true;
    setPending(true);
    const generation = preview.generation;
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyLearner(
      {
        kind,
        target: row?.id ?? "",
        expectedRevision: revision,
        input: kind === A.INVITE ? input : undefined,
        reason,
        confirmed,
      },
      generation,
    );
    busy.current = false;
    setPending(false);
    if (!result.ok) setError(result.error);
    else onClose();
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open && !busy.current) onClose();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t(`actions.${kind}`)}
        onOpenChange={(open) => {
          if (!open && !busy.current) onClose();
        }}
      />
      <div className="flex min-w-0 flex-col gap-4 p-5" aria-busy={pending}>
        <p className="rounded-control bg-info-subtle p-3 text-sm">{t("policy")}</p>
        {row ? (
          <p className="font-semibold">
            {row.name} · {row.email}
          </p>
        ) : (
          <>
            <TextInput
              label={t("name")}
              value={input.name}
              onChange={(name) => setInput({ ...input, name })}
              isRequired
            />
            <TextInput
              label={t("email")}
              value={input.email}
              onChange={(email) => setInput({ ...input, email })}
              isRequired
            />
            <Selector
              label={t("course")}
              value={input.courseSlug}
              options={courses.map((item) => ({ value: item.course.slug, label: item.course.title }))}
              onChange={(courseSlug) => {
                const next = courses.find((item) => item.course.slug === courseSlug);
                setInput({
                  ...input,
                  courseSlug,
                  versionId: next?.versioning.history[0]?.id ?? "",
                  cohortId: groups.find((item) => item.scope === next?.scope)?.id ?? "",
                });
              }}
            />
            <Selector
              label={t("group")}
              value={input.cohortId}
              options={groups
                .filter((item) => item.scope === course?.scope)
                .map((item) => ({ value: item.id, label: item.name }))}
              onChange={(cohortId) => setInput({ ...input, cohortId })}
            />
            <Selector
              label={t("edition")}
              value={input.versionId}
              options={(course?.versioning.history ?? []).map((item) => ({
                value: item.id,
                label: t("version", { number: item.number }),
              }))}
              onChange={(versionId) => setInput({ ...input, versionId })}
            />
          </>
        )}
        <TextArea label={t("reason")} value={reason} onChange={setReason} isRequired rows={2} />
        <p className="text-sm text-fg-muted">
          {t(
            kind === A.INVITE || kind === A.RESEND
              ? "inviteImpact"
              : kind === A.APPROVE
                ? "approveImpact"
                : kind === A.SUSPEND
                  ? "suspendImpact"
                  : "historyImpact",
          )}
        </p>
        {error ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${error}`)}
          </p>
        ) : null}
        {error === INSTRUCTOR_ERRORS.CONFLICT ? (
          <CheckboxInput
            size="sm"
            label={t("reviewLatest")}
            value={false}
            onChange={(value) => {
              if (value) {
                setRevision(
                  preview.model.managedLearners.find((item) => item.id === row?.id)?.revision ?? revision,
                );
                setError(null);
                setConfirmed(false);
              }
            }}
          />
        ) : null}
        <CheckboxInput
          size="sm"
          label={t("confirm")}
          value={confirmed}
          onChange={setConfirmed}
          isDisabled={pending}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button label={tRoot("cancel")} variant="secondary" onClick={onClose} isDisabled={pending} />
          <Button
            label={t("confirmAction")}
            variant="primary"
            onClick={submit}
            isDisabled={!confirmed || !reason.trim()}
            isLoading={pending}
          />
        </div>
      </div>
    </Dialog>
  );
}
