"use client";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  SESSION_CHANNELS,
  SESSION_DISCLOSURES as D,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import type { SessionSettings } from "@/entities/instructor/sessions/assessmentSession.types";

export function SessionDisclosureFields({
  settings,
  maximum,
  onChange,
  isReadOnly,
}: {
  settings: SessionSettings;
  maximum: number;
  onChange: (settings: SessionSettings) => void;
  isReadOnly: boolean;
}) {
  const t = useTranslations("instructor.sessions");
  return (
    <fieldset className="min-w-0 space-y-3 border-t border-border pt-4">
      <legend className="text-base font-semibold">{t("visibilitySettings")}</legend>
      <p className="text-xs leading-relaxed text-fg-muted">{t("releaseNote")}</p>
      <section className="grid min-w-0 gap-3 sm:grid-cols-2">
        {SESSION_CHANNELS.map((channel) => (
          <Selector
            key={channel}
            label={t(channel)}
            value={settings.disclosure[channel]}
            onChange={(value) => {
              const rule = Object.values(D).find((rule) => rule === value);
              if (rule) onChange({ ...settings, disclosure: { ...settings.disclosure, [channel]: rule } });
            }}
            options={Object.values(D).map((value) => ({ value, label: t(value) }))}
            isDisabled={isReadOnly}
          />
        ))}
        {SESSION_CHANNELS.some((channel) => settings.disclosure[channel] === D.THRESHOLD) ? (
          <NumberInput
            label={t("thresholdValue")}
            value={settings.threshold}
            min={0}
            max={maximum}
            onChange={(threshold) => onChange({ ...settings, threshold })}
            isDisabled={isReadOnly}
          />
        ) : null}
      </section>
      <CheckboxInput
        label={t("hideIncorrectAnswers")}
        description={t("hideIncorrectNote")}
        value={settings.hideIncorrectAnswers}
        isDisabled={isReadOnly}
        onChange={(hideIncorrectAnswers) => onChange({ ...settings, hideIncorrectAnswers })}
      />
    </fieldset>
  );
}
