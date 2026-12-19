"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { PersonalClassEditor } from "./PersonalClassEditor";
import { PersonalClassManagement } from "./PersonalClassManagement";
export function TeachingGroupsPage({ cohortId }: { cohortId?: string }) {
  const t = useTranslations("instructor.groups");
  const tPersonal = useTranslations("teaching.classes");
  const preview = useInstructorPreview();
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const group = cohortId ? groups.find((item) => item.id === cohortId) : undefined;
  if (cohortId && !group) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  const filtered = groups.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold">{group?.name ?? tPersonal("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{tPersonal("descriptionIntro")}</p>
      </header>
      <p className="rounded-control bg-info-subtle p-4 text-sm">{tPersonal("noCourseRequired")}</p>
      {!group ? (
        <Button variant="primary" size="sm" label={tPersonal("create")} onClick={() => setEditorOpen(true)} />
      ) : null}
      {editorOpen ? <PersonalClassEditor group={group} onClose={() => setEditorOpen(false)} /> : null}
      {group ? (
        <>
          <Button size="sm" variant="secondary" href={STUDIO_ROUTES.studioCohorts} label={t("back")} />
          <PersonalClassManagement group={group} onEdit={() => setEditorOpen(true)} />
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="font-semibold">{t("responsibility")}</h2>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={group.instructorName} size="md" />
              <div>
                <p className="text-sm font-medium">{group.instructorName}</p>
              </div>
            </div>
          </section>
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="font-semibold">{t("assignedCourses")}</h2>
            <ul className="mt-3 space-y-2">
              {preview.model.courseAssignments
                .filter((item) => item.cohortId === group.id)
                .map((item) => {
                  const course = preview.model.courses.find(
                    (record) => record.course.slug === item.courseSlug,
                  );
                  return (
                    <li key={item.id} className="text-sm">
                      {course?.course.title} ·{" "}
                      {t("version", {
                        number:
                          course?.versioning.history.find((version) => version.id === item.versionId)
                            ?.number ?? 0,
                      })}{" "}
                      · {t(`states.${item.state}`)}
                    </li>
                  );
                })}
            </ul>
            <Button
              className="mt-4"
              size="sm"
              variant="primary"
              href={STUDIO_ROUTES.studioAssignments}
              label={t("assignments")}
            />
          </section>
        </>
      ) : (
        <>
          <TextInput label={t("search")} value={search} onChange={setSearch} />
          {!filtered.length ? (
            <EmptyState title={t("empty")} description={t("emptyNote")} />
          ) : (
            <ul className="grid min-w-0 gap-4 md:grid-cols-2">
              {filtered.map((item) => (
                <li key={item.id} className="rounded-card border border-border bg-surface p-5">
                  <p className="text-xs text-fg-muted">
                    {tPersonal(item.personal.archived ? "archived" : "personal")}
                  </p>
                  <h2 className="mt-2 text-lg font-semibold">{item.name}</h2>
                  <p className="mt-2 text-sm text-fg-muted">{t("members", { count: item.members.length })}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Avatar name={item.instructorName} size="sm" />
                    <span className="text-sm">{item.instructorName}</span>
                  </div>
                  <Button
                    className="mt-4"
                    size="sm"
                    variant="secondary"
                    href={STUDIO_ROUTES.studioCohort(item.id)}
                    label={t("open")}
                  />
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="secondary"
            size="sm"
            href={STUDIO_ROUTES.studioAssignments}
            label={t("assignments")}
          />
        </>
      )}
    </div>
  );
}
