"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { PersonalClassEditor } from "./PersonalClassEditor";
import { ClassDetailView } from "./classes/ClassDetailView";
import { ClassListView } from "./classes/ClassListView";

export function TeachingGroupsPage({ cohortId }: { cohortId?: string }) {
  const t = useTranslations("instructor.groups");
  const preview = useInstructorPreview();
  const [editorOpen, setEditorOpen] = useState(false);
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const group = cohortId ? groups.find((item) => item.id === cohortId) : undefined;
  if (cohortId && !group) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  return (
    <>
      {group ? (
        <ClassDetailView group={group} onEdit={() => setEditorOpen(true)} />
      ) : (
        <ClassListView groups={groups} onCreate={() => setEditorOpen(true)} />
      )}
      {editorOpen ? <PersonalClassEditor group={group} onClose={() => setEditorOpen(false)} /> : null}
    </>
  );
}
