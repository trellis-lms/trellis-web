"use client";
import { useTranslations } from "next-intl";
import { LiveRoomGate } from "@/features/learning/shared/liveChallenge/LiveRoomGate";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LiveProjector } from "./LiveProjector";
import { useServerHost } from "./useServerHost";

export function ServerLiveProjector({ roomId }: { roomId: string }) {
  const t = useTranslations("liveChallenge.host");
  const { now, query, room: hostRoom, isLive, link, onUseHere } = useServerHost(roomId);
  return (
    <LiveRoomGate
      query={query}
      room={hostRoom}
      isLive={isLive}
      link={link}
      onUseHere={onUseHere}
      back={{ label: t("leave"), href: STUDIO_ROUTES.studioCohorts }}
    >
      {(room) => <LiveProjector room={room} now={now} />}
    </LiveRoomGate>
  );
}
