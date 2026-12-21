"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { PersonalClassEditor } from "./PersonalClassEditor";
import { ClassDetailView } from "./classes/ClassDetailView";
import { ClassListView } from "./classes/ClassListView";

export function TeachingGroupsPage({
  cohortId,
  opensEditor = false,
}: {
  cohortId?: string;
  /** Sent here to make a class: the form is already open. */
  opensEditor?: boolean;
}) {
  const t = useTranslations("instructor.groups");
  const preview = useInstructorPreview();
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(opensEditor);
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const group = cohortId ? groups.find((item) => item.id === cohortId) : undefined;
  if (cohortId && !group) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  function closeEditor() {
    setEditorOpen(false);
    // Otherwise a reload would open the form again.
    if (opensEditor) router.replace(STUDIO_ROUTES.studioCohorts);
  }
  return (
    <>
      {group ? (
        <ClassDetailView group={group} onEdit={() => setEditorOpen(true)} />
      ) : (
        <ClassListView groups={groups} onCreate={() => setEditorOpen(true)} />
      )}
      {editorOpen ? <PersonalClassEditor group={group} onClose={closeEditor} /> : null}
    </>
  );
}
