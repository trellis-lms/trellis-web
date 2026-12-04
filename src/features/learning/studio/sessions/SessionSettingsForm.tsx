"use client";
import {
  SESSION_FIELDS as F,
  SESSION_DEFAULTS as DEFAULTS,
} from "@/entities/instructor/assessmentSession.constants";
import { sessionModePreset } from "@/entities/instructor/assessmentSession.preview";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  SESSION_AUDIENCES as A,
  SESSION_MODES as M,
  SESSION_ACTIONS as ACT,
  SESSION_STATES as S,
} from "@/entities/instructor/assessmentSession.constants";
import {
  audienceLearners,
  eligibleSessionLearners,
  sessionPreflight,
  sessionHasAttempts,
  canManageSession,
} from "@/entities/instructor/assessmentSession.selectors";
import { authoringAssets } from "@/entities/instructor/authoringDocument.preview";
import type { AssessmentSession, SessionCommand } from "@/entities/instructor/assessmentSession.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/InstructorPreviewContext";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { SessionCommandDialog } from "./SessionCommandDialog";
export function SessionSettingsForm({
  session,
  isNew = false,
}: {
  session: AssessmentSession;
  isNew?: boolean;
}) {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview(),
    router = useRouter();
  const [settings, setSettings] = useState(session.settings),
    [revision, setRevision] = useState(session.revision),
    [command, setCommand] = useState<SessionCommand | null>(null);
  const course = preview.model.courses.find((c) => c.course.slug === session.courseSlug);
  const stale = !isNew && revision !== session.revision,
    terminal = session.state === S.ARCHIVED || session.state === S.CANCELLED;
  const readOnly = !canManageSession(preview.persona) || terminal;
  const locked = readOnly || sessionHasAttempts(session);
  const update = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) =>
    setSettings({ ...settings, [key]: value });
  const eligible = eligibleSessionLearners(preview.model, session, preview.persona),
    included = audienceLearners(preview.model, session, settings, preview.persona),
    checks = sessionPreflight(preview.model, { ...session, settings }, preview.persona);
  const assets = course ? authoringAssets(course, preview.model.revokedAuthoringAssets) : [];
  const audienceOptions =
    settings.audience === A.COHORTS
      ? preview.model.teachingCohorts
          .filter((c) => eligible.some((l) => l.cohortId === c.id))
          .map((c) => ({ id: c.id, name: c.name }))
      : eligible.map((l) => ({ id: l.id, name: l.name }));
  return (
    <section className="min-w-0 space-y-5 rounded-card border border-border bg-surface p-4">
      {locked ? <p className="rounded-control bg-info-subtle p-3 text-sm">{t("locked")}</p> : null}
      {stale ? (
        <p role="alert" className="text-sm text-danger">
          {t("reviewCurrent")}
        </p>
      ) : null}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <TextInput
          label={t("name")}
          value={settings.name}
          onChange={(v) => update(F.NAME, v)}
          isDisabled={readOnly}
        />
        <Selector
          label={t("mode")}
          value={settings.mode}
          onChange={(v) => {
            const mode = Object.values(M).find((m) => m === v);
            if (mode) setSettings({ ...settings, ...sessionModePreset(mode) });
          }}
          options={Object.values(M).map((value) => ({ value, label: t(value) }))}
          isDisabled={locked}
        />
        <TextArea
          label={t("purpose")}
          value={settings.purpose}
          onChange={(v) => update(F.PURPOSE, v)}
          isDisabled={readOnly}
        />
        <TextInput
          label={t("paperHeader")}
          value={settings.paperHeader}
          onChange={(v) => update(F.HEADER, v)}
          isDisabled={readOnly}
        />
        <DateTimeInput
          hasClear
          label={t("opensAt")}
          value={settings.opensAt ? (settings.opensAt.slice(0, 16) as ISODateTimeString) : undefined}
          onChange={(v) => update(F.OPENS, v ? `${v.slice(0, 16)}:00Z` : "")}
          isDisabled={locked}
        />
        <DateTimeInput
          hasClear
          label={t("closesAt")}
          value={settings.closesAt ? (settings.closesAt.slice(0, 16) as ISODateTimeString) : undefined}
          onChange={(v) => update(F.CLOSES, v ? `${v.slice(0, 16)}:00Z` : "")}
          isDisabled={locked}
        />
        <fieldset className="space-y-2">
          <NumberInput
            label={t("duration")}
            value={settings.durationMinutes}
            onChange={(v) => update(F.DURATION, v)}
            isDisabled={locked || settings.durationMinutes === null}
          />
          <CheckboxInput
            size="sm"
            label={t("unlimited")}
            value={settings.durationMinutes === null}
            onChange={(v) => update(F.DURATION, v ? null : DEFAULTS.DURATION)}
            isDisabled={locked}
          />
        </fieldset>
        <fieldset className="space-y-2">
          <NumberInput
            label={t("attempts")}
            value={settings.maxAttempts}
            onChange={(v) => update(F.ATTEMPTS, v)}
            isDisabled={locked || settings.maxAttempts === null}
          />
          <CheckboxInput
            size="sm"
            label={t("unlimited")}
            value={settings.maxAttempts === null}
            onChange={(v) => update(F.ATTEMPTS, v ? null : DEFAULTS.ATTEMPTS)}
            isDisabled={locked}
          />
        </fieldset>
      </div>
      <Selector
        label={t("audience")}
        value={settings.audience}
        options={Object.values(A).map((value) => ({ value, label: t(value) }))}
        onChange={(v) => {
          const value = Object.values(A).find((a) => a === v);
          if (value) setSettings({ ...settings, audience: value, audienceIds: [] });
        }}
        isDisabled={locked}
      />
      <p className="text-xs text-fg-muted">{t("eligibilityNote")}</p>
      {settings.audience !== A.ALL ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {audienceOptions.map((l) => (
            <li key={l.id}>
              <CheckboxInput
                size="sm"
                label={l.name}
                value={settings.audienceIds.includes(l.id)}
                isDisabled={locked}
                onChange={(checked) =>
                  update(
                    F.AUDIENCE_IDS,
                    checked
                      ? [...settings.audienceIds, l.id]
                      : settings.audienceIds.filter((id) => id !== l.id),
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-sm text-fg-muted">{t("included", { count: included.length })}</p>
      <InstructorRichTextField
        id={`${session.id}-instructions`}
        label={t("instructions")}
        value={settings.instructions}
        onChange={(v) => update(F.INSTRUCTIONS, v)}
        assets={assets}
        isReadOnly={readOnly}
      />
      <InstructorRichTextField
        id={`${session.id}-notice`}
        label={t("notice")}
        value={settings.notice}
        onChange={(v) => update(F.NOTICE, v)}
        assets={assets}
        isReadOnly={readOnly}
      />
      <section className="rounded-control bg-canvas p-3">
        <h2 className="text-sm font-semibold">{t("preflight")}</h2>
        {checks.length ? (
          <ul className="mt-2 list-inside list-disc text-sm text-danger">
            {checks.map((key) => (
              <li key={key}>{t(`${key}Check`)}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-success">{t("preflightReady")}</p>
        )}
      </section>
      <div className="flex flex-wrap justify-end gap-2">
        {!isNew ? (
          <Button
            variant="secondary"
            label={t("reviewCurrent")}
            onClick={() => {
              setSettings(session.settings);
              setRevision(session.revision);
            }}
          />
        ) : null}
        <Button
          label={t(isNew ? "create" : "save")}
          isDisabled={readOnly || stale || checks.length > 0}
          onClick={() =>
            setCommand(
              isNew
                ? {
                    kind: ACT.CREATE,
                    sessionId: "",
                    expectedRevision: 0,
                    courseSlug: session.courseSlug,
                    versionId: session.versionId,
                    assessmentId: session.assessmentId,
                    settings,
                    reason: "",
                    confirmed: false,
                  }
                : {
                    kind: ACT.SAVE,
                    sessionId: session.id,
                    expectedRevision: revision,
                    settings,
                    reason: "",
                    confirmed: false,
                  },
            )
          }
        />
      </div>
      {command ? (
        <SessionCommandDialog
          command={command}
          affected={included.map((l) => l.name)}
          onClose={() => setCommand(null)}
          onSuccess={(result) => {
            if (isNew) {
              const created = result.model.assessmentSessions.at(-1);
              if (created) router.push(STUDIO_ROUTES.studioSession(created.id));
            } else setRevision(revision + 1);
          }}
        />
      ) : null}
    </section>
  );
}
