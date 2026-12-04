"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { CHAT_ACTIONS, MESSAGE_STATES } from "@/entities/messaging/messaging.constants";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";
import type { MessagingController } from "../hooks/useMessaging";
export function MessagingScenarios({
  chat,
  threadId,
  screen,
  onScreen,
  onReset,
}: {
  chat: MessagingController;
  threadId: string | null;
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
        <Button
          label={t("simulateDelivered")}
          isDisabled={!threadId}
          onClick={() => {
            if (threadId) {
              chat.execute({ kind: CHAT_ACTIONS.RECEIPT, threadId, state: MESSAGE_STATES.DELIVERED });
            }
          }}
        />
        <Button
          label={t("simulateRead")}
          isDisabled={!threadId}
          onClick={() => {
            if (threadId) {
              chat.execute({ kind: CHAT_ACTIONS.RECEIPT, threadId, state: MESSAGE_STATES.READ });
            }
          }}
        />
        <Button
          label={t("simulateTyping")}
          isDisabled={!threadId}
          onClick={() => chat.setTyping(chat.typing ? null : threadId)}
        />
        <Button
          label={t("simulateIncoming")}
          onClick={() => {
            const target = threadId ?? chat.model.threads[0]?.id;
            if (target) {
              chat.execute({ kind: CHAT_ACTIONS.INCOMING, threadId: target, isOpen: target === threadId });
            }
            chat.setTyping(null);
          }}
        />
        <Button label={t("reset")} onClick={onReset} />
      </div>
    </div>
  );
}
