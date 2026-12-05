"use client";
import {
  SESSION_FIELDS as F,
  SESSION_DEFAULTS as DEFAULTS,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { SESSION_LATE_POLICIES as LP } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { sessionModePreset } from "@/entities/instructor/sessions/assessmentSession.defaults";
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
  SESSION_MODES as M,
  SESSION_ACTIONS as ACT,
  SESSION_STATES as S,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  audienceLearners,
  sessionPreflight,
  sessionHasAttempts,
  sessionMaximum,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import type {
  AssessmentSession,
  SessionCommand,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { SessionCommandDialog } from "./SessionCommandDialog";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { SessionAudienceField } from "./SessionAudienceField";
import { SessionDisclosureFields } from "./SessionDisclosureFields";
import type { SessionSettings } from "@/entities/instructor/sessions/assessmentSession.types";
import { SessionSettingsPreview } from "./SessionSettingsPreview";
export function SessionSettingsForm({
  session,
  isNew = false,
  onDirtyChange,
}: {
  session: AssessmentSession;
  isNew?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const t = useTranslations("instructor.sessions"),
    tRuntime = useTranslations("importFirst.runtime"),
    preview = useInstructorPreview(),
    router = useRouter(),
    navigation = useWorkspaceNavigation();
  const [settings, setSettings] = useState(session.settings),
    [revision, setRevision] = useState(session.revision),
    [command, setCommand] = useState<SessionCommand | null>(null),
    [modeChange, setModeChange] = useState<SessionSettings["mode"] | null>(null),
    [showPreview, setShowPreview] = useState(false);
  const course = preview.model.courses.find((c) => c.course.slug === session.courseSlug);
  const stale = !isNew && revision !== session.revision,
    terminal = session.state === S.ARCHIVED || session.state === S.CANCELLED;
  const readOnly = !canManageSession(preview.persona) || terminal;
  const locked = readOnly || sessionHasAttempts(session);
  const dirty = JSON.stringify(settings) !== JSON.stringify(session.settings);
  function change(next: SessionSettings) {
    setSettings(next);
    const dirty = JSON.stringify(next) !== JSON.stringify(session.settings);
    onDirtyChange?.(dirty);
    navigation?.markDirty(
      isNew ? STUDIO_ROUTES.studioNewSession : STUDIO_ROUTES.studioSession(session.id),
      dirty,
    );
  }
  const update = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) =>
    change({ ...settings, [key]: value });
  const included = audienceLearners(preview.model, session, settings, preview.persona),
    checks = sessionPreflight(preview.model, { ...session, settings }, preview.persona);
  const assets = course ? authoringAssets(course, preview.model.revokedAuthoringAssets) : [];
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
            if (mode && mode !== settings.mode) setModeChange(mode);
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
      <div className="grid gap-4 sm:grid-cols-2">
        <DateTimeInput
          hasClear
          label={tRuntime("dueAt")}
          value={settings.dueAt ? (settings.dueAt.slice(0, 16) as ISODateTimeString) : undefined}
          onChange={(v) => update(F.DUE, v ? `${v.slice(0, 16)}:00Z` : "")}
          isDisabled={locked}
        />
        <Selector
          label={tRuntime("latePolicy")}
          value={settings.lateSubmission}
          options={[
            { value: LP.REJECT, label: tRuntime("reject") },
            { value: LP.UNTIL_CLOSE, label: tRuntime("untilClose") },
          ]}
          onChange={(value) => update(F.LATE, value === LP.UNTIL_CLOSE ? LP.UNTIL_CLOSE : LP.REJECT)}
          isDisabled={locked}
        />
        <p className="text-sm text-fg-muted">{tRuntime("noAssistance")}</p>
      </div>
      <SessionAudienceField
        session={session}
        settings={settings}
        onChange={change}
        isReadOnly={locked || Boolean(session.publishedAt)}
      />
      <SessionDisclosureFields
        settings={settings}
        maximum={sessionMaximum(preview.model, session)}
        onChange={change}
        isReadOnly={readOnly}
      />
      <details className="min-w-0 space-y-3 border-t border-border pt-4">
        <summary className="cursor-pointer font-semibold">{t("presentationSettings")}</summary>
        <InstructorRichTextField
          id={`${session.id}-instructions`}
          label={t("instructions")}
          value={settings.instructions}
          onChange={(v) => update(F.INSTRUCTIONS, v)}
          assets={assets}
          isReadOnly={readOnly}
          size="sm"
        />
        <InstructorRichTextField
          id={`${session.id}-notice`}
          label={t("notice")}
          value={settings.notice}
          onChange={(v) => update(F.NOTICE, v)}
          assets={assets}
          isReadOnly={readOnly}
          size="sm"
        />
      </details>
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
      <p role="status" className="text-xs text-fg-muted">
        {t(dirty ? "unsavedSettings" : "storedSettings")}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button label={t("previewSettings")} variant="secondary" onClick={() => setShowPreview(true)} />
        {!isNew ? (
          <Button
            variant="secondary"
            label={t("reviewCurrent")}
            onClick={() => {
              change(session.settings);
              setRevision(session.revision);
            }}
          />
        ) : null}
        <Button
          variant="primary"
          label={t(isNew ? "create" : "save")}
          isDisabled={readOnly || stale || checks.length > 0 || (!isNew && !dirty)}
          onClick={() =>
            setCommand(
              isNew
                ? {
                    kind: ACT.CREATE,
                    sessionId: "",
                    expectedRevision: 0,
                    source: session.source,
                    classId: session.classId,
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
      {showPreview ? (
        <SessionSettingsPreview
          settings={settings}
          assets={assets}
          participantNames={included.map((l) => l.name)}
          onClose={() => setShowPreview(false)}
        />
      ) : null}
      {modeChange ? (
        <Dialog
          isOpen
          purpose="form"
          onOpenChange={(open) => {
            if (!open) setModeChange(null);
          }}
        >
          <DialogHeader title={t("changeMode")} />
          <section className="space-y-4 p-5">
            <p className="text-sm">{t("modeChangeNote", { mode: t(modeChange) })}</p>
            <p className="text-sm text-fg-muted">{t("modeChangePreserved")}</p>
            <footer className="flex flex-wrap justify-end gap-2">
              <Button label={t("cancel")} variant="secondary" onClick={() => setModeChange(null)} />
              <Button
                variant="primary"
                label={t("applyPreset")}
                onClick={() => {
                  change({ ...settings, ...sessionModePreset(modeChange) });
                  setModeChange(null);
                }}
              />
            </footer>
          </section>
        </Dialog>
      ) : null}
      {command ? (
        <SessionCommandDialog
          command={command}
          affected={included.map((l) => l.name)}
          onClose={() => setCommand(null)}
          onSuccess={(result) => {
            navigation?.markDirty(
              isNew ? STUDIO_ROUTES.studioNewSession : STUDIO_ROUTES.studioSession(session.id),
              false,
            );
            if (isNew) {
              const created = result.model.assessmentSessions.at(-1);
              if (created) router.push(STUDIO_ROUTES.studioSession(created.id));
            } else {
              setRevision(
                result.model.assessmentSessions.find((s) => s.id === session.id)?.revision ?? revision,
              );
              onDirtyChange?.(false);
            }
          }}
        />
      ) : null}
    </section>
  );
}
