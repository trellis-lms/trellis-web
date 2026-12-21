"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import type { MessagingController } from "../hooks/useMessaging";
export function MessagingScenarios({
  chat,
  screen,
  onScreen,
  onReset,
}: {
  chat: MessagingController;
  screen: ScreenState;
  onScreen: (screen: ScreenState) => void;
  onReset: () => void;
}) {
  const t = useTranslations("messaging");
  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-xs text-fg-muted">
        {t("previewNotice")} {t("scenarioNote")}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Switch label={t("online")} value={chat.online} onChange={chat.setOnline} />
        <Switch label={t("failNext")} value={chat.failNext} onChange={chat.setFailNext} />
        <Selector
          label={t("screenState")}
          value={screen}
          onChange={(value) => {
            const found = Object.values(SCREEN_STATES).find((item) => item === value);
            if (found) {
              onScreen(found);
            }
          }}
          options={Object.values(SCREEN_STATES).map((value) => ({ value, label: t(`screens.${value}`) }))}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button label={t("reset")} onClick={onReset} />
      </div>
    </div>
  );
}
