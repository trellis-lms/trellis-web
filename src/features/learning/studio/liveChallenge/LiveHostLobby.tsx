"use client";
import { useTranslations } from "next-intl";
import type { LiveHostRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";

export function LiveHostLobby({ room }: { room: LiveHostRoom }) {
  const t = useTranslations("liveChallenge.host"),
    tScreen = useTranslations("liveChallenge.screen");
  return (
    <div className="relative isolate flex min-h-72 flex-1 flex-col items-center justify-center gap-4 overflow-hidden rounded-t-card p-6 text-center">
      <ColorBlocks />
      <p className="relative text-8xl font-semibold tabular-nums xl:text-9xl">{room.playerCount}</p>
      <h2 className="relative text-3xl font-semibold">{t("waiting")}</h2>
      <p role="status" className="sr-only">
        {tScreen("ready", { count: room.playerCount })}
      </p>
      <p className="relative max-w-lg text-base text-balance text-fg-muted">
        {t("waitingNote", { name: room.className })}
      </p>
      {room.skippedCount ? (
        <p className="relative text-sm text-warning">{t("skipped", { count: room.skippedCount })}</p>
      ) : null}
    </div>
  );
}
