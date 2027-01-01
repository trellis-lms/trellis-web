"use client";

import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { ON_DEVICE_ROUTES, OTHER_BROWSER_ROUTES } from "@/entities/appConfig/appConfig.constants";
import type { TranslationRouting } from "@/entities/appConfig/appConfig.types";

export type TranslationRoutingCardProps = {
  routing: TranslationRouting;
  onChange: (routing: TranslationRouting) => void;
};

/** Which translator each kind of browser uses, and whether browser translations are shared. */
export function TranslationRoutingCard({ routing, onChange }: TranslationRoutingCardProps) {
  const t = useTranslations("adminTranslation.routing");
  const onDevice = Object.values(ON_DEVICE_ROUTES);
  const others = Object.values(OTHER_BROWSER_ROUTES);

  return (
    <section aria-labelledby="translation-routing" className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 id="translation-routing" className="text-lg font-semibold">
          {t("title")}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">{t("hint")}</p>
      </div>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Selector
          label={t("onDevice.label")}
          description={t("onDevice.hint")}
          value={routing.onDevice}
          options={onDevice.map((value) => ({ value, label: t(`onDevice.${value}`) }))}
          onChange={(value) => {
            const route = onDevice.find((candidate) => candidate === value);
            if (route) onChange({ ...routing, onDevice: route });
          }}
        />
        <Selector
          label={t("otherBrowsers.label")}
          description={t("otherBrowsers.hint")}
          value={routing.otherBrowsers}
          options={others.map((value) => ({ value, label: t(`otherBrowsers.${value}`) }))}
          onChange={(value) => {
            const route = others.find((candidate) => candidate === value);
            if (route) onChange({ ...routing, otherBrowsers: route });
          }}
        />
      </div>
      <Switch
        label={t("share")}
        value={routing.shareBrowserTranslations}
        onChange={(shareBrowserTranslations: boolean) => onChange({ ...routing, shareBrowserTranslations })}
      />
    </section>
  );
}
