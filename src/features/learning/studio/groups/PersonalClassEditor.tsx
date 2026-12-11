"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { PERSONAL_CLASS_ACTIONS as A } from "@/entities/instructor/groups/teachingGroups.constants";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";

export function PersonalClassEditor({ group, onClose }: { group?: TeachingCohort; onClose: () => void }) {
  const t = useTranslations("teaching.classes");
  const tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview();
  const navigation = useWorkspaceNavigation();
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.personal?.description ?? "");
  const [courseSlug, setCourseSlug] = useState(group?.personal?.courseSlug ?? "");
  const [expectedRevision] = useState(group?.revision ?? 0);
  const [generation] = useState(preview.generation);
  const [error, setError] = useState<InstructorError | null>(null);
  const key = group ? STUDIO_ROUTES.studioCohort(group.id) : STUDIO_ROUTES.studioCohorts;
  function close() {
    navigation?.markDirty(key, false);
    onClose();
  }
  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
      purpose="form"
    >
      <DialogHeader
        title={t(group ? "edit" : "create")}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = { name, description, courseSlug: courseSlug || null };
          const result = preview.applyPersonalClass(
            group
              ? { kind: A.EDIT, cohortId: group.id, expectedRevision, ...fields }
              : { kind: A.CREATE, ...fields },
            generation,
          );
          if (result.ok) close();
          else setError(result.error);
        }}
      >
        <p className="text-sm text-fg-muted">{t("noCourseRequired")}</p>
        <TextInput
          label={t("name")}
          value={name}
          onChange={(value) => {
            setName(value);
            navigation?.markDirty(key, true);
          }}
        />
        <TextArea
          label={t("description")}
          value={description}
          onChange={(value) => {
            setDescription(value);
            navigation?.markDirty(key, true);
          }}
          rows={3}
        />
        <Selector
          label={t("optionalCourse")}
          value={courseSlug}
          onChange={(value) => {
            setCourseSlug(value);
            navigation?.markDirty(key, true);
          }}
          options={[
            { value: "", label: t("withoutCourse") },
            ...preview.model.courses
              .filter(preview.canRead)
              .map((course) => ({ value: course.course.slug, label: course.course.title })),
          ]}
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tErrors(error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={close} />
          <Button
            variant="primary"
            type="submit"
            label={t(group ? "save" : "create")}
            isDisabled={!name.trim()}
          />
        </div>
      </form>
    </Dialog>
  );
}
