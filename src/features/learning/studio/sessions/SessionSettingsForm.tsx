"use client";
import {
  SESSION_FIELDS as F,
  SESSION_DEFAULTS as DEFAULTS,
  SESSION_MODES as M,
  SESSION_ACTIONS as ACT,
  SESSION_STATES as S,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { SESSION_LATE_POLICIES as LP } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { sessionModePreset } from "@/entities/instructor/sessions/assessmentSession.defaults";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import {
  audienceLearners,
  sessionPreflight,
  sessionHasAttempts,
  hasStatementSet,
  sessionMaximum,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type {
  AssessmentSession,
  SessionCommand,
  SessionSettings,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { localWallClockToUtc, toLocalWallClock } from "@/shared/lib/wallClock";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  Eye,
  FileText,
  Keyboard,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Settings,
} from "@/ui/icons/lucide";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { InstructorRichTextField } from "../shared/InstructorRichTextField";
import { SessionCommandDialog } from "./SessionCommandDialog";
import { SessionAudienceField } from "./SessionAudienceField";
import { SessionDisclosureFields } from "./SessionDisclosureFields";
import { SessionSettingsPreview } from "./SessionSettingsPreview";
import { SettingRow, SettingsSection } from "./settings/SettingsSection";
import { SettingsToc } from "./settings/SettingsToc";
import { InputFields, SecurityFields, ShuffleFields, VisibilityFields } from "./settings/DeliveryFields";

// The pickers show and edit wall-clock time in the app zone; the store keeps the UTC instant.
const toApiMinute = (value: string | undefined) => (value ? (localWallClockToUtc(value) ?? "") : "");
const toInputMinute = (value: string) => (value ? (toLocalWallClock(value) as ISODateTimeString) : undefined);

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
    tPage = useTranslations("instructor.sessions.settingsPage"),
    tRuntime = useTranslations("importFirst.runtime"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview(),
    router = useRouter(),
    navigation = useWorkspaceNavigation();
  const busy = useRef(false);
  const [creating, setCreating] = useState(false),
    [createError, setCreateError] = useState<InstructorError | null>(null);
  const [settings, setSettings] = useState(session.settings),
    [revision, setRevision] = useState(session.revision),
    [command, setCommand] = useState<SessionCommand | null>(null),
    [modeChange, setModeChange] = useState<SessionSettings["mode"] | null>(null),
    [showPreview, setShowPreview] = useState(false);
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
  const assets: [] = [];
  const saveDisabled = readOnly || stale || checks.length > 0 || (!isNew && !dirty);
  const fields = { settings, onChange: change, isReadOnly: readOnly };
  const save = () =>
    setCommand({
      kind: ACT.SAVE,
      sessionId: session.id,
      expectedRevision: revision,
      settings,
      reason: "",
      confirmed: false,
    });
  // Creating a round needs no reason and no dialog: "Giao đề" opens it at once, "Lưu nháp" keeps it draft.
  async function createRound(open: boolean) {
    if (busy.current) return;
    busy.current = true;
    setCreating(true);
    setCreateError(null);
    const result = await preview.applySession(
      {
        kind: ACT.CREATE,
        sessionId: "",
        expectedRevision: 0,
        source: session.source,
        classId: session.classId,
        settings,
        open,
        reason: "",
        confirmed: true,
      },
      preview.generation,
    );
    if (!result.ok) {
      busy.current = false;
      setCreating(false);
      setCreateError(result.error);
      return;
    }
    navigation?.markDirty(STUDIO_ROUTES.studioNewSession, false);
    const created = result.model.assessmentSessions.at(-1);
    if (created) router.push(STUDIO_ROUTES.studioSession(created.id));
  }
  const actions = (
    <div className="flex flex-wrap gap-2 @5xl:flex-col @5xl:items-stretch">
      {isNew ? (
        <>
          <Button
            variant="primary"
            label={t("create")}
            isDisabled={saveDisabled}
            isLoading={creating}
            onClick={() => void createRound(true)}
          />
          <Button
            variant="secondary"
            label={t("saveDraft")}
            isDisabled={saveDisabled || creating}
            onClick={() => void createRound(false)}
          />
        </>
      ) : (
        <Button variant="primary" label={t("save")} isDisabled={saveDisabled} onClick={save} />
      )}
      <Button label={t("previewSettings")} variant="secondary" onClick={() => setShowPreview(true)} />
      {!isNew && dirty ? (
        <Button
          variant="ghost"
          label={tPage("discard")}
          onClick={() => {
            change(session.settings);
            setRevision(session.revision);
          }}
        />
      ) : null}
    </div>
  );
  return (
    // The page sits between the app sidebar and the round rail, so the viewport says nothing about how
    // much room is left: every breakpoint here is a container query on the form's own width.
    <div className="@container min-w-0">
      <div className="grid min-w-0 gap-5 @5xl:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="sticky top-0 z-sticky -mx-1 min-w-0 bg-canvas px-1 py-2 @5xl:hidden">
          <SettingsToc />
        </div>
        <div className="min-w-0 space-y-5">
          {createError ? (
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {tRoot(`errors.${createError}`)}
            </p>
          ) : null}
          {locked ? <p className="rounded-control bg-info-subtle p-3 text-sm">{t("locked")}</p> : null}
          {stale ? (
            <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
              {t("reviewCurrent")}
            </p>
          ) : null}

          <SettingsSection
            id="mode"
            icon={SlidersHorizontal}
            title={tPage("sections.mode.title")}
            description={tPage("sections.mode.description")}
          >
            <RadioList
              label={t("mode")}
              isLabelHidden
              value={settings.mode}
              onChange={(value) => {
                const mode = Object.values(M).find((m) => m === value);
                if (mode && mode !== settings.mode) setModeChange(mode);
              }}
              isDisabled={locked}
            >
              {Object.values(M).map((value) => (
                <RadioListItem
                  key={value}
                  value={value}
                  label={t(value)}
                  description={tPage(`modes.${value}`)}
                />
              ))}
            </RadioList>
          </SettingsSection>

          <SettingsSection
            id="general"
            icon={Settings}
            title={tPage("sections.general.title")}
            description={tPage("sections.general.description")}
          >
            <SettingRow title={tPage("fields.identity.title")} description={tPage("fields.identity.note")}>
              <TextInput
                label={t("name")}
                value={settings.name}
                onChange={(v) => update(F.NAME, v)}
                isDisabled={readOnly}
              />
              <TextArea
                label={t("purpose")}
                value={settings.purpose}
                onChange={(v) => update(F.PURPOSE, v)}
                isDisabled={readOnly}
              />
            </SettingRow>
            <SettingRow title={t("duration")} description={tPage("fields.durationNote")}>
              <div className="grid gap-3 @md:grid-cols-[minmax(0,12rem)_auto] @md:items-end">
                <NumberInput
                  label={t("duration")}
                  isLabelHidden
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
              </div>
            </SettingRow>
            <SettingRow title={tPage("fields.window")} description={tPage("fields.windowNote")}>
              <div className="grid gap-3 @md:grid-cols-2">
                <DateTimeInput
                  hasClear
                  label={t("opensAt")}
                  value={toInputMinute(settings.opensAt)}
                  onChange={(v) => update(F.OPENS, toApiMinute(v))}
                  isDisabled={locked}
                />
                <DateTimeInput
                  hasClear
                  label={t("closesAt")}
                  value={toInputMinute(settings.closesAt)}
                  onChange={(v) => update(F.CLOSES, toApiMinute(v))}
                  isDisabled={locked}
                />
                <DateTimeInput
                  hasClear
                  label={tRuntime("dueAt")}
                  value={toInputMinute(settings.dueAt)}
                  onChange={(v) => update(F.DUE, toApiMinute(v))}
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
              </div>
              <p className="rounded-control bg-warning-subtle p-3 text-xs leading-relaxed">
                {tPage("fields.windowWarning")}
              </p>
              <Button
                size="sm"
                variant="ghost"
                label={tPage("fields.windowReset")}
                isDisabled={locked || (!settings.opensAt && !settings.closesAt && !settings.dueAt)}
                onClick={() => change({ ...settings, opensAt: "", closesAt: "", dueAt: "" })}
              />
            </SettingRow>
            <SettingRow title={t("audience")} description={tPage("fields.audienceNote")}>
              <SessionAudienceField
                session={session}
                settings={settings}
                onChange={change}
                isReadOnly={locked || Boolean(session.publishedAt)}
              />
            </SettingRow>
            <SettingRow
              title={tPage("fields.computerLab")}
              description={tPage("fields.computerLabNote")}
              badge={<Badge variant="neutral" label={tPage("fields.notEnforced")} />}
            >
              <CheckboxInput
                label={tPage("fields.computerLabToggle")}
                value={settings.delivery.computerLab}
                onChange={(computerLab) => update(F.DELIVERY, { ...settings.delivery, computerLab })}
                isDisabled={readOnly}
              />
            </SettingRow>
          </SettingsSection>

          <SettingsSection
            id="security"
            icon={ShieldCheck}
            title={tPage("sections.security.title")}
            description={tPage("sections.security.description")}
          >
            <SettingRow title={t("attempts")} description={tPage("fields.attemptsNote")}>
              <div className="grid gap-3 @md:grid-cols-[minmax(0,12rem)_auto] @md:items-end">
                <NumberInput
                  label={t("attempts")}
                  isLabelHidden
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
              </div>
            </SettingRow>
            <SecurityFields {...fields} />
          </SettingsSection>

          <SettingsSection
            id="shuffle"
            icon={Shuffle}
            title={tPage("sections.shuffle.title")}
            description={tPage("sections.shuffle.description")}
          >
            <ShuffleFields {...fields} />
          </SettingsSection>

          <SettingsSection
            id="input"
            icon={Keyboard}
            title={tPage("sections.input.title")}
            description={tPage("sections.input.description")}
          >
            <InputFields {...fields} />
          </SettingsSection>

          <SettingsSection
            id="disclosure"
            icon={Eye}
            title={tPage("sections.disclosure.title")}
            description={t("releaseNote")}
          >
            <SessionDisclosureFields
              settings={settings}
              maximum={sessionMaximum(preview.model, session)}
              onChange={change}
              isReadOnly={readOnly}
              isScoringLocked={locked}
              hasStatements={hasStatementSet(preview.model, session)}
            />
            <VisibilityFields {...fields} />
          </SettingsSection>

          <SettingsSection
            id="other"
            icon={FileText}
            title={tPage("sections.other.title")}
            description={tPage("sections.other.description")}
          >
            <SettingRow title={t("paperHeader")} description={tPage("fields.paperHeaderNote")}>
              <TextInput
                label={t("paperHeader")}
                isLabelHidden
                value={settings.paperHeader}
                onChange={(v) => update(F.HEADER, v)}
                isDisabled={readOnly}
              />
            </SettingRow>
            <SettingRow title={t("instructions")} description={tPage("fields.instructionsNote")}>
              <InstructorRichTextField
                id={`${session.id}-instructions`}
                label={t("instructions")}
                value={settings.instructions}
                onChange={(v) => update(F.INSTRUCTIONS, v)}
                assets={assets}
                isReadOnly={readOnly}
                size="sm"
              />
            </SettingRow>
            <SettingRow title={t("notice")} description={tPage("fields.noticeNote")}>
              <InstructorRichTextField
                id={`${session.id}-notice`}
                label={t("notice")}
                value={settings.notice}
                onChange={(v) => update(F.NOTICE, v)}
                assets={assets}
                isReadOnly={readOnly}
                size="sm"
              />
            </SettingRow>
          </SettingsSection>
        </div>

        <aside className="hidden min-w-0 @5xl:block">
          <div className="sticky top-4 space-y-4">
            <SettingsToc />
            <section className="space-y-3 rounded-card border border-border bg-surface p-4">
              <Preflight checks={checks} />
              <p role="status" className="text-xs text-fg-muted">
                {t(dirty ? "unsavedSettings" : "storedSettings")}
              </p>
              {actions}
            </section>
          </div>
        </aside>

        <div className="sticky bottom-0 z-sticky -mx-1 space-y-2 border-t border-border bg-canvas px-1 py-3 @5xl:hidden">
          <Preflight checks={checks} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-xs text-fg-muted">
              {t(dirty ? "unsavedSettings" : "storedSettings")}
            </p>
            {actions}
          </div>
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
              setRevision(
                result.model.assessmentSessions.find((s) => s.id === session.id)?.revision ?? revision,
              );
              onDirtyChange?.(false);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function Preflight({ checks }: { checks: ReturnType<typeof sessionPreflight> }) {
  const t = useTranslations("instructor.sessions");
  return checks.length ? (
    <ul className="space-y-1 text-xs text-danger" aria-label={t("preflight")}>
      {checks.map((key) => (
        <li key={key}>{t(`${key}Check`)}</li>
      ))}
    </ul>
  ) : (
    <p className="text-xs text-success">{t("preflightReady")}</p>
  );
}
