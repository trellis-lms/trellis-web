"use client";
import { useTranslations } from "next-intl";
import { LiveRoomGate } from "@/features/learning/shared/liveChallenge/LiveRoomGate";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LiveHostConsole } from "./LiveHostConsole";
import { useServerHost } from "./useServerHost";

export function ServerLiveHost({ roomId }: { roomId: string }) {
  const t = useTranslations("liveChallenge.host");
  const { now, actions, ...gate } = useServerHost(roomId);
  return (
    <LiveRoomGate {...gate} back={{ label: t("leave"), href: STUDIO_ROUTES.studioCohorts }}>
      {(room) => <LiveHostConsole room={room} now={now} actions={actions} />}
    </LiveRoomGate>
  );
}
