"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { LocaleSwitcher } from "@/app/[locale]/_components/LocaleSwitcher";
import { LegalLinks } from "@/features/legal/shared/LegalLinks";
import { useThemeMode } from "@/shared/hooks/useThemeMode";
import { applyTheme, THEMES, type Theme } from "@/shared/lib/theme";
import { SettingsRow } from "@/ui/layout/SettingsRow";
import { SettingsSectionHeader } from "@/ui/layout/SettingsSectionHeader";

const THEME_OPTIONS: readonly Theme[] = [THEMES.LIGHT, THEMES.DARK];

function isTheme(value: string): value is Theme {
  return THEME_OPTIONS.some((theme) => theme === value);
}

/** Interface language and appearance: both apply at once and stay on this device. */
export function AccountPreferencesSection() {
  const t = useTranslations("account");
  const theme = useThemeMode();

  return (
    <div className="flex min-w-0 flex-col">
      <SettingsSectionHeader title={t("preferences.title")} description={t("preferences.description")} />
      <SettingsRow label={t("details.language")} description={t("preferences.languageDescription")}>
        <LocaleSwitcher />
      </SettingsRow>
      <SettingsRow label={t("details.appearance")} description={t("preferences.appearanceDescription")}>
        <Selector
          label={t("details.appearance")}
          isLabelHidden
          size="sm"
          width={128}
          value={theme === "system" ? THEMES.LIGHT : theme}
          onChange={(value) => {
            if (isTheme(value)) applyTheme(value);
          }}
          options={THEME_OPTIONS.map((value) => ({ value, label: t(`themes.${value}`) }))}
        />
      </SettingsRow>
      <SettingsRow label={t("preferences.legalTitle")} description={t("preferences.legalDescription")}>
        <LegalLinks className="text-sm" />
      </SettingsRow>
    </div>
  );
}
