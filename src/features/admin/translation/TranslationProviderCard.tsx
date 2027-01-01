"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Switch } from "@astryxdesign/core/Switch";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  GEMINI_TERMS_URL,
  TRANSLATION_LIMIT_MAXIMA,
  TRANSLATION_PROVIDER_KEY_PAGES,
  TRANSLATION_PROVIDER_NAMES,
  TRANSLATION_PROVIDER_STATES,
  TRANSLATION_TEST_OUTCOMES,
} from "@/entities/adminTranslation/translationProviders.constants";
import { useTestTranslationProvider } from "@/entities/adminTranslation/translationProviders.queries";
import type {
  TranslationProviderSetting,
  TranslationProviderState,
  TranslationProviderStatus,
} from "@/entities/adminTranslation/translationProviders.types";
import {
  translationProviderState,
  translationTestErrorKey,
} from "@/entities/adminTranslation/translationProviders.utils";
import type { Locale } from "@/i18n/routing";
import { DATE_STYLES, dayKey, formatDateTime, formatNumber, formatTime } from "@/shared/lib/format";
import { ArrowDown, ArrowUp, ExternalLink } from "@/ui/icons/lucide";

const STATE_VARIANTS: Record<TranslationProviderState, BadgeVariant> = {
  [TRANSLATION_PROVIDER_STATES.ACTIVE]: "success",
  [TRANSLATION_PROVIDER_STATES.OFF]: "neutral",
  [TRANSLATION_PROVIDER_STATES.NO_KEY]: "neutral",
  [TRANSLATION_PROVIDER_STATES.REJECTED]: "error",
  [TRANSLATION_PROVIDER_STATES.RATE_LIMITED]: "warning",
  [TRANSLATION_PROVIDER_STATES.NO_CREDIT]: "error",
  [TRANSLATION_PROVIDER_STATES.OVERLOADED]: "warning",
  [TRANSLATION_PROVIDER_STATES.CAP_REACHED]: "error",
};
const LINK_CLASSES = "inline-flex items-center gap-1 text-sm font-medium text-fg-brand underline";

export type TranslationProviderCardProps = {
  status: TranslationProviderStatus;
  setting: TranslationProviderSetting;
  position: number;
  total: number;
  /** The viewer may enter, remove and test keys. */
  canManageKey: boolean;
  onMove: (direction: number) => void;
  onChange: (setting: TranslationProviderSetting) => void;
  onEnterKey: () => void;
  onRemoveKey: () => void;
};

/** The hour alone while it happened today, which is what the reader compares with the clock. */
function since(at: string, locale: Locale): string {
  return dayKey(at) === dayKey(new Date().toISOString())
    ? formatTime(at, locale)
    : formatDateTime(at, locale, DATE_STYLES.SHORT);
}

/** One AI account: its key, its model, whether and when it is used, and a way to try it. */
export function TranslationProviderCard({
  status,
  setting,
  position,
  total,
  canManageKey,
  onMove,
  onChange,
  onEnterKey,
  onRemoveKey,
}: TranslationProviderCardProps) {
  const t = useTranslations("adminTranslation.provider");
  const locale = useLocale() as Locale;
  const test = useTestTranslationProvider();
  const name = TRANSLATION_PROVIDER_NAMES[status.id];
  const state = translationProviderState(status, setting.enabled);
  const outcome = test.data?.outcome;
  const isOk = outcome === TRANSLATION_TEST_OUTCOMES.OK;

  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-4 sm:p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{name}</h3>
            <Badge
              variant={STATE_VARIANTS[state]}
              label={t(`states.${state}`, { time: status.limit ? since(status.limit.since, locale) : "" })}
            />
          </div>
          <p className="mt-1 text-xs text-fg-muted">{t("order", { position, total })}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <IconButton
            size="sm"
            variant="ghost"
            label={t("moveUp", { name })}
            icon={<Icon icon={ArrowUp} size="sm" />}
            isDisabled={position === 1}
            onClick={() => onMove(-1)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label={t("moveDown", { name })}
            icon={<Icon icon={ArrowDown} size="sm" />}
            isDisabled={position === total}
            onClick={() => onMove(1)}
          />
        </div>
      </div>

      {status.id === "gemini" ? (
        <p className="rounded-card bg-warning-subtle px-3 py-2 text-sm">
          {t("geminiNote")}{" "}
          <a className={LINK_CLASSES} href={GEMINI_TERMS_URL} target="_blank" rel="noreferrer">
            {t("geminiTerms")}
          </a>
        </p>
      ) : null}

      {status.needsKey ? (
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-sm">
            {status.saved ? t("endsWith", { lastFour: status.saved.lastFour }) : t("noKey")}
            {status.saved ? (
              <span className="block text-xs text-fg-muted">
                {t("savedMeta", {
                  author: status.saved.by ?? t("unknownAuthor"),
                  time: formatDateTime(status.saved.at, locale),
                })}
              </span>
            ) : null}
          </p>
          {state === TRANSLATION_PROVIDER_STATES.REJECTED ? (
            <p className="text-sm text-danger">{t("rejectedHint", { name })}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {canManageKey ? (
              <>
                <Button
                  size="sm"
                  variant={state === TRANSLATION_PROVIDER_STATES.NO_KEY ? "primary" : "secondary"}
                  label={status.saved ? t("replace") : t("enter")}
                  aria-label={status.saved ? t("replaceFor", { name }) : t("enterFor", { name })}
                  onClick={onEnterKey}
                />
                {status.saved ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("remove")}
                    aria-label={t("removeFor", { name })}
                    onClick={onRemoveKey}
                  />
                ) : null}
              </>
            ) : null}
            <a
              className={LINK_CLASSES}
              href={TRANSLATION_PROVIDER_KEY_PAGES[status.id]}
              target="_blank"
              rel="noreferrer"
            >
              {t("getKey")}
              <Icon icon={ExternalLink} size="xsm" />
            </a>
          </div>
        </div>
      ) : null}

      <Switch
        label={t("enable")}
        value={setting.enabled}
        onChange={(enabled: boolean) => onChange({ ...setting, enabled })}
      />
      <TextInput
        label={t("model")}
        description={t("modelHint", { model: status.defaultModel })}
        value={setting.model}
        hasSpellCheck={false}
        autoComplete="off"
        width="100%"
        onChange={(model: string) => onChange({ ...setting, model })}
      />

      {status.characters && setting.monthlyCharLimit !== undefined ? (
        <div className="flex min-w-0 flex-col gap-2">
          <NumberInput
            label={t("characterLimit")}
            description={t("characterLimitHint")}
            value={setting.monthlyCharLimit}
            min={0}
            max={TRANSLATION_LIMIT_MAXIMA.MONTHLY_CHARS}
            isIntegerOnly
            isWheelEnabled={false}
            width="100%"
            onChange={(monthlyCharLimit: number) => onChange({ ...setting, monthlyCharLimit })}
          />
          <p className="text-sm">
            {t("characters", {
              used: formatNumber(status.characters.used, locale),
              limit: formatNumber(setting.monthlyCharLimit, locale),
            })}
            {status.characters.reserved > 0 ? (
              <span className="block text-xs text-fg-muted">
                {t("charactersReserved", { reserved: formatNumber(status.characters.reserved, locale) })}
              </span>
            ) : null}
          </p>
        </div>
      ) : null}

      {canManageKey && (status.saved || !status.needsKey) ? (
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Button
            size="sm"
            variant="secondary"
            label={t("test")}
            aria-label={t("testFor", { name })}
            isLoading={test.isPending}
            onClick={() => test.mutate({ provider: status.id, model: setting.model })}
          />
          <p aria-live="polite" className={isOk ? "text-sm text-success" : "text-sm text-danger"}>
            {test.isError ? t(`testErrors.${translationTestErrorKey(test.error)}`) : null}
            {outcome && !test.isError ? t(`outcomes.${outcome}`) : null}
          </p>
        </div>
      ) : null}

      {status.characters ? null : (
        <p className="text-xs text-fg-muted">
          {t("tokens", {
            input: formatNumber(status.inputTokensToday, locale),
            output: formatNumber(status.outputTokensToday, locale),
          })}
        </p>
      )}
    </li>
  );
}
