"use client";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { PARTICIPATION } from "@/entities/instructor/sessions/assessmentSession.constants";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  participationStatus,
  canReadSession,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import {
  SESSION_STATES,
  SESSION_MODES,
  SESSION_FILTER_ALL as ALL,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function SessionListPage() {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview();
  const [search, setSearch] = useState(""),
    [course, setCourse] = useState(ALL),
    [state, setState] = useState(ALL),
    [mode, setMode] = useState(ALL),
    [attentionOnly, setAttentionOnly] = useState(false);
  const courses = preview.model.courses.filter(preview.canRead);
  const attention = (s: (typeof preview.model.assessmentSessions)[number]) =>
    s.participants.filter((p) => {
      const status = participationStatus(preview.model, s, p);
      return status === PARTICIPATION.PENDING || status === PARTICIPATION.READY;
    }).length;
  const sessions = preview.model.assessmentSessions.filter(
    (s) =>
      s.source.kind !== "classroom" &&
      canReadSession(preview.model, preview.persona, s, preview.userId) &&
      (!attentionOnly || attention(s) > 0) &&
      (course === ALL || s.courseSlug === course) &&
      (state === ALL || s.state === state) &&
      (mode === ALL || s.settings.mode === mode) &&
      s.settings.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  return (
    <section className="min-w-0 space-y-5">
      <header className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-3xl text-sm text-fg-muted">{t("description")}</p>
        </div>
        <Button
          variant="primary"
          label={t("create")}
          href={STUDIO_ROUTES.studioNewSession}
          isDisabled={!canManageSession(preview.persona)}
        />
      </header>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <TextInput label={t("name")} value={search} onChange={setSearch} />
        <Selector
          label={t("courseFilter")}
          value={course}
          onChange={setCourse}
          options={[
            { value: ALL, label: t("anyCourse") },
            ...courses.map((c) => ({ value: c.course.slug, label: c.course.title })),
          ]}
        />
        <Selector
          label={t("sessionStatus")}
          value={state}
          onChange={setState}
          options={[
            { value: ALL, label: t("any") },
            ...Object.values(SESSION_STATES).map((value) => ({ value, label: t(`states.${value}`) })),
          ]}
        />
        <Selector
          label={t("mode")}
          value={mode}
          onChange={setMode}
          options={[
            { value: ALL, label: t("anyMode") },
            ...Object.values(SESSION_MODES).map((value) => ({ value, label: t(value) })),
          ]}
        />
      </div>
      <CheckboxInput size="sm" label={t("attentionOnly")} value={attentionOnly} onChange={setAttentionOnly} />
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {sessions.map((s) => (
          <li key={s.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-4">
            <div className="min-w-0 flex-1 basis-48">
              <h2 className="font-semibold break-words">{s.settings.name}</h2>
              <p className="mt-1 text-xs text-fg-muted">
                {deliverySnapshot(preview.model, s)?.title} · {t(s.settings.mode)} · {t(`states.${s.state}`)}
              </p>
              <p className="mt-1 text-xs text-fg-muted">
                {t("included", { count: s.participants.length })} · {t("attention", { count: attention(s) })}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              label={t("open")}
              href={STUDIO_ROUTES.studioSession(s.id)}
            />
          </li>
        ))}
      </ul>
      {!sessions.length ? <EmptyState title={t("empty")} /> : null}
    </section>
  );
}
