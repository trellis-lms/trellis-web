"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  SESSION_DEFAULTS as DEFAULTS,
  SESSION_FIELDS as F,
  SESSION_LIMITS as LIMITS,
  SESSION_GROUP_ORDER as GO,
  SESSION_IDENTITY_FIELDS as IDENTITY,
  SESSION_KEYBOARDS as KB,
  SESSION_PASSWORD_MAX,
  SESSION_DELIVERY_FIELDS as DF,
  SESSION_PROCTORING as PR,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import type {
  SessionDelivery,
  SessionSettings,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { SettingRow } from "./SettingsSection";

const ERROR = "error" as const;

/** These settings have no learner-side runtime or backend yet; the badge says so on screen. */
function NotEnforced() {
  const t = useTranslations("instructor.sessions.settingsPage.fields");
  return <Badge variant="neutral" label={t("notEnforced")} />;
}

type FieldsProps = {
  settings: SessionSettings;
  onChange: (settings: SessionSettings) => void;
  isReadOnly: boolean;
};

function useDelivery({ settings, onChange }: FieldsProps) {
  return <K extends keyof SessionDelivery>(key: K, value: SessionDelivery[K]) =>
    onChange({ ...settings, delivery: { ...settings.delivery, [key]: value } });
}

const toggled = <T,>(values: T[], value: T, on: boolean) =>
  on ? [...new Set([...values, value])] : values.filter((v) => v !== value);

export function SecurityFields(props: FieldsProps) {
  const t = useTranslations("instructor.sessions.settingsPage.fields"),
    set = useDelivery(props),
    { delivery } = props.settings,
    disabled = props.isReadOnly;
  return (
    <>
      <SettingRow title={t("password")} description={t("passwordNote")} badge={<NotEnforced />}>
        <TextInput
          label={t("password")}
          isLabelHidden
          type="password"
          value={delivery.password}
          autoComplete="new-password"
          status={
            delivery.password.length > SESSION_PASSWORD_MAX
              ? { type: ERROR, message: t("passwordTooLong", { max: SESSION_PASSWORD_MAX }) }
              : undefined
          }
          placeholder={t("passwordPlaceholder")}
          onChange={(password) => set(DF.PASSWORD, password)}
          isDisabled={disabled}
        />
      </SettingRow>
      <SettingRow title={t("proctoring")} description={t("proctoringNote")} badge={<NotEnforced />}>
        <RadioList
          label={t("proctoring")}
          isLabelHidden
          value={delivery.proctoring}
          onChange={(value) => {
            const mode = Object.values(PR).find((m) => m === value);
            if (mode) set(DF.PROCTORING, mode);
          }}
          isDisabled={disabled}
        >
          {Object.values(PR).map((value) => (
            <RadioListItem
              key={value}
              value={value}
              label={t(`proctoringModes.${value}.label`)}
              description={t(`proctoringModes.${value}.description`)}
            />
          ))}
        </RadioList>
      </SettingRow>
      <SettingRow title={t("requireFullScreen")} description={t("requireFullScreenNote")}>
        <CheckboxInput
          label={t("requireFullScreenToggle")}
          value={props.settings.requireFullScreen}
          onChange={(on) => props.onChange({ ...props.settings, [F.FULL_SCREEN]: on })}
          isDisabled={disabled}
        />
      </SettingRow>
      <SettingRow title={t("autoSubmit")} description={t("autoSubmitNote")}>
        <div className="grid gap-3 @md:grid-cols-[auto_minmax(0,10rem)] @md:items-end">
          <CheckboxInput
            label={t("autoSubmitToggle")}
            value={props.settings.autoSubmitAfterLeaves !== null}
            onChange={(on) =>
              props.onChange({ ...props.settings, [F.AUTO_SUBMIT]: on ? DEFAULTS.LEAVES : null })
            }
            isDisabled={disabled}
          />
          <NumberInput
            label={t("autoSubmitCount")}
            isLabelHidden
            min={1}
            max={LIMITS.LEAVES}
            value={props.settings.autoSubmitAfterLeaves}
            onChange={(value) => props.onChange({ ...props.settings, [F.AUTO_SUBMIT]: value })}
            isDisabled={disabled || props.settings.autoSubmitAfterLeaves === null}
          />
        </div>
      </SettingRow>
      <SettingRow title={t("learnerIdentity")} description={t("learnerIdentityNote")} badge={<NotEnforced />}>
        <div className="grid gap-2 @md:grid-cols-2">
          {Object.values(IDENTITY).map((field) => (
            <CheckboxInput
              key={field}
              size="sm"
              label={t(`identityFields.${field}`)}
              value={delivery.identityFields.includes(field)}
              onChange={(on) => set(DF.IDENTITY_FIELDS, toggled(delivery.identityFields, field, on))}
              isDisabled={disabled}
            />
          ))}
        </div>
      </SettingRow>
      <SettingRow title={t("appOnly")} description={t("appOnlyNote")} badge={<NotEnforced />}>
        <CheckboxInput
          label={t("appOnlyToggle")}
          value={delivery.appOnly}
          onChange={(appOnly) => set(DF.APP_ONLY, appOnly)}
          isDisabled={disabled}
        />
      </SettingRow>
    </>
  );
}

export function ShuffleFields(props: FieldsProps) {
  const t = useTranslations("instructor.sessions.settingsPage.fields"),
    set = useDelivery(props),
    { delivery } = props.settings,
    disabled = props.isReadOnly;
  return (
    <>
      <SettingRow title={t("shuffleQuestions")} description={t("shuffleQuestionsNote")}>
        <CheckboxInput
          label={t("shuffleQuestionsToggle")}
          value={delivery.shuffleQuestions}
          onChange={(on) => set(DF.SHUFFLE_QUESTIONS, on)}
          isDisabled={disabled}
        />
      </SettingRow>
      <SettingRow title={t("shuffleOptions")} description={t("shuffleOptionsNote")}>
        <CheckboxInput
          label={t("shuffleOptionsToggle")}
          value={delivery.shuffleOptions}
          onChange={(on) => set(DF.SHUFFLE_OPTIONS, on)}
          isDisabled={disabled}
        />
      </SettingRow>
      <SettingRow
        title={t("groupOrder")}
        description={delivery.shuffleQuestions ? t("groupOrderNote") : t("groupOrderNeedsShuffle")}
      >
        <RadioList
          label={t("groupOrder")}
          isLabelHidden
          value={delivery.groupOrder}
          onChange={(value) => {
            const order = Object.values(GO).find((o) => o === value);
            if (order) set(DF.GROUP_ORDER, order);
          }}
          isDisabled={disabled || !delivery.shuffleQuestions}
        >
          {Object.values(GO).map((value) => (
            <RadioListItem
              key={value}
              value={value}
              label={t(`groupOrders.${value}.label`)}
              description={t(`groupOrders.${value}.description`)}
            />
          ))}
        </RadioList>
      </SettingRow>
      <SettingRow title={t("groupDisplay")} badge={<NotEnforced />}>
        <CheckboxInput
          label={t("hideGroupTitles")}
          description={t("hideGroupTitlesNote")}
          value={delivery.hideGroupTitles}
          onChange={(on) => set(DF.HIDE_GROUP_TITLES, on)}
          isDisabled={disabled}
        />
        <CheckboxInput
          label={t("restartNumbering")}
          description={t("restartNumberingNote")}
          value={delivery.restartNumbering}
          onChange={(on) => set(DF.RESTART_NUMBERING, on)}
          isDisabled={disabled}
        />
      </SettingRow>
    </>
  );
}

export function InputFields(props: FieldsProps) {
  const t = useTranslations("instructor.sessions.settingsPage.fields"),
    set = useDelivery(props),
    { delivery } = props.settings;
  return (
    <SettingRow title={t("keyboards")} description={t("keyboardsNote")} badge={<NotEnforced />}>
      <div className="grid gap-3 @md:grid-cols-3">
        {Object.values(KB).map((keyboard) => {
          const on = delivery.keyboards.includes(keyboard);
          return (
            <div
              key={keyboard}
              className={`rounded-control border p-3 transition-colors duration-fast ${
                on ? "border-fg-brand bg-info-subtle" : "border-border"
              }`}
            >
              <CheckboxInput
                size="sm"
                label={t(`keyboardKinds.${keyboard}.label`)}
                description={t(`keyboardKinds.${keyboard}.description`)}
                value={on}
                onChange={(next) => set(DF.KEYBOARDS, toggled(delivery.keyboards, keyboard, next))}
                isDisabled={props.isReadOnly}
              />
            </div>
          );
        })}
      </div>
      {!delivery.keyboards.length ? (
        <p role="alert" className="text-xs text-danger">
          {t("keyboardsRequired")}
        </p>
      ) : null}
    </SettingRow>
  );
}

export function VisibilityFields(props: FieldsProps) {
  const t = useTranslations("instructor.sessions.settingsPage.fields"),
    set = useDelivery(props),
    { delivery } = props.settings,
    disabled = props.isReadOnly;
  return (
    <SettingRow title={t("learnerView")} description={t("learnerViewNote")}>
      <CheckboxInput
        label={t("hideAttemptCount")}
        value={delivery.hideAttemptCount}
        onChange={(on) => set(DF.HIDE_ATTEMPT_COUNT, on)}
        isDisabled={disabled}
      />
    </SettingRow>
  );
}
