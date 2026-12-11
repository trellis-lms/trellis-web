"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadTeachingCohort } from "@/entities/instructor/groups/teachingGroups.preview";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { TEACHING_CONTEXTS } from "@/entities/instructor/model/instructor.constants";
import { PersonalClassEditor } from "./PersonalClassEditor";
import { PersonalClassManagement } from "./PersonalClassManagement";
export function TeachingGroupsPage({ cohortId }: { cohortId?: string }) {
  const t = useTranslations("instructor.groups");
  const tPersonal = useTranslations("teaching.classes");
  const preview = useInstructorPreview();
  const locale = useLocale();
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const personal = preview.context === TEACHING_CONTEXTS.PERSONAL;
  const groups = preview.model.teachingCohorts.filter((item) => canReadTeachingCohort(preview.persona, item));
  const group = cohortId ? groups.find((item) => item.id === cohortId) : undefined;
  if (cohortId && !group) return <EmptyState title={t("unavailable")} description={t("unavailableNote")} />;
  const filtered = groups.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold">
          {group?.name ?? (personal ? tPersonal("title") : t("title"))}
        </h1>
        <p className="mt-2 text-sm text-fg-muted">
          {personal ? tPersonal("descriptionIntro") : t("description")}
        </p>
      </header>
      {personal ? (
        <p className="rounded-control bg-info-subtle p-4 text-sm">{tPersonal("noCourseRequired")}</p>
      ) : (
        <p className="rounded-control bg-info-subtle p-4 text-sm">{t("adminOnly")}</p>
      )}
      {personal && !group ? (
        <Button variant="primary" size="sm" label={tPersonal("create")} onClick={() => setEditorOpen(true)} />
      ) : null}
      {editorOpen ? <PersonalClassEditor group={group} onClose={() => setEditorOpen(false)} /> : null}
      {group ? (
        <>
          <Button size="sm" variant="secondary" href={STUDIO_ROUTES.studioCohorts} label={t("back")} />
          {group.personal ? (
            <PersonalClassManagement group={group} onEdit={() => setEditorOpen(true)} />
          ) : null}
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="font-semibold">{t("responsibility")}</h2>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={group.instructorName} size="md" />
              <div>
                <p className="text-sm font-medium">{group.instructorName}</p>
                <p className="mt-1 text-xs text-fg-muted">{group.organizationName}</p>
              </div>
            </div>
            {!group.personal
              ? group.grants
                  .filter((item) => item.persona === preview.persona)
                  .map((grant) => (
                    <p key={grant.from} className="mt-3 text-xs text-fg-muted">
                      {t("period", {
                        from: formatDateTime(grant.from, locale),
                        until: formatDateTime(grant.until, locale),
                      })}
                    </p>
                  ))
              : null}
          </section>
          {!group.personal ? (
            <section className="rounded-card border border-border bg-surface p-5">
              <h2 className="font-semibold">{t("members", { count: group.members.length })}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {group.members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center gap-3 rounded-control border border-border p-3"
                  >
                    <Avatar name={member.name} size="sm" />
                    <span className="text-sm">{member.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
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
                  <p className="text-xs text-fg-muted">{item.organizationName}</p>
                  {item.personal ? (
                    <p className="text-xs text-fg-muted">
                      {tPersonal(item.personal.archived ? "archived" : "personal")}
                    </p>
                  ) : null}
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
