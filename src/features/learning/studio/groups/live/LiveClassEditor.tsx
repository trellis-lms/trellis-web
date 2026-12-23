"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  CLASS_DESCRIPTION_MAX,
  CLASS_ERROR_CODES,
  CLASS_ERROR_MESSAGES,
  CLASS_NAME_MAX,
} from "@/entities/classes/classes.constants";
import { toClassRequest, validateClassDraft, type ClassDraft } from "@/entities/classes/classes.mappers";
import { useCreateClass, useEditClass, useTeachingClass } from "@/entities/classes/classes.queries";
import type { ClassView } from "@/entities/classes/classes.types";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { fieldError } from "@/shared/lib/formStatus";
import { useWorkspaceNavigation } from "../../../shared/WorkspaceNavigationContext";

/**
 * Creates a class, or edits one against the version it was opened at. When someone saved in between,
 * the save is refused and what the teacher typed stays in the form.
 */
export function LiveClassEditor({
  teachingClass,
  onClose,
}: {
  teachingClass?: ClassView;
  onClose: () => void;
}) {
  const t = useTranslations("teaching.classes"),
    tRoot = useTranslations();
  const navigation = useWorkspaceNavigation();
  const [draft, setDraft] = useState<ClassDraft>({
    name: teachingClass?.name ?? "",
    description: teachingClass?.description ?? "",
  });
  const [version, setVersion] = useState(teachingClass?.version ?? 0),
    [showErrors, setShowErrors] = useState(false),
    // One key per form, so a retried create makes one class.
    [key] = useState(() => crypto.randomUUID());
  const create = useCreateClass(),
    edit = useEditClass(),
    latest = useTeachingClass(teachingClass?.id ?? "");
  const saving = create.isPending || edit.isPending;
  const failure = teachingClass ? edit.error : create.error;
  const isConflict = ApiError.is(failure, CLASS_ERROR_CODES.VERSION_MISMATCH);
  const errors = validateClassDraft(draft);
  const dirtyKey = teachingClass ? STUDIO_ROUTES.studioCohort(teachingClass.id) : STUDIO_ROUTES.studioCohorts;

  function close() {
    navigation?.markDirty(dirtyKey, false);
    onClose();
  }
  function change(fields: Partial<ClassDraft>) {
    setDraft((current) => ({ ...current, ...fields }));
    navigation?.markDirty(dirtyKey, true);
  }
  function submit() {
    setShowErrors(true);
    if (errors.name || errors.description || saving) return;
    const body = toClassRequest(draft);
    if (teachingClass) edit.mutate({ id: teachingClass.id, version, body }, { onSuccess: close });
    else create.mutate({ body, key }, { onSuccess: close });
  }
  /** Takes the version someone else saved, keeping the teacher's text, so the next save is a choice. */
  async function takeLatest() {
    const fresh = await latest.refetch();
    if (fresh.data?.version !== undefined) {
      setVersion(fresh.data.version);
      edit.reset();
    }
  }

  const nameError =
    showErrors && errors.name ? t(`live.form.name.${errors.name}`, { max: CLASS_NAME_MAX }) : undefined;
  const descriptionError =
    showErrors && errors.description
      ? t("live.form.description.tooLong", { max: CLASS_DESCRIPTION_MAX })
      : undefined;

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t(teachingClass ? "edit" : "create")}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      />
      <form
        noValidate
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="text-sm text-fg-muted">{t("noCourseRequired")}</p>
        <TextInput
          label={t("name")}
          value={draft.name}
          isRequired
          description={t("live.form.name.hint", { max: CLASS_NAME_MAX })}
          status={fieldError(nameError)}
          statusVariant="detached"
          onChange={(name) => change({ name })}
        />
        <TextArea
          label={t("description")}
          value={draft.description}
          isOptional
          description={t("live.form.description.hint", { max: CLASS_DESCRIPTION_MAX })}
          status={fieldError(descriptionError)}
          statusVariant="detached"
          onChange={(description) => change({ description })}
          rows={3}
        />
        {failure ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-control bg-danger-subtle p-3">
            <p className="text-sm text-danger">
              {getApiErrorMessage(failure, tRoot, { codeMessages: CLASS_ERROR_MESSAGES })}
            </p>
            {isConflict ? (
              <Button
                variant="secondary"
                size="sm"
                label={t("live.form.takeLatest")}
                isLoading={latest.isFetching}
                onClick={() => void takeLatest()}
              />
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={close} />
          <Button
            variant="primary"
            type="submit"
            label={t(teachingClass ? "save" : "create")}
            isLoading={saving}
            isDisabled={isConflict}
          />
        </div>
      </form>
    </Dialog>
  );
}
