"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Spinner } from "@astryxdesign/core/Spinner";
import { LIVE_ERROR_MESSAGES } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { LIVE_LIMITS } from "@/entities/liveChallenge/liveChallenge.constants";
import { LINK_STATES as L, type LinkState } from "@/entities/liveChallenge/liveChallenge.link";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";
import { isMissingResource } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { Gamepad2, LogOut, MonitorSmartphone, Users, WifiOff } from "@/ui/icons/lucide";
import { LiveNotice } from "./LiveNotice";

type Props<Room> = {
  query: { error: unknown; refetch: () => unknown };
  /** Null until the first snapshot, or the stored result of a finished game. */
  room: Room | null;
  /** The game still runs, so the connection matters. */
  isLive: boolean;
  link: LinkState;
  onUseHere: () => void;
  back: { label: string; href: string };
  children: (room: Room) => ReactNode;
};

/** What stands between a person and the room: loading, no room, no seat, or a lost connection. */
export function LiveRoomGate<Room>({ query, room, isLive, link, onUseHere, back, children }: Props<Room>) {
  const t = useTranslations("liveChallenge"),
    tRoot = useTranslations(),
    tClosed = useTranslations("shell.closed");
  // Why the seat is gone says more than "not found", which is all the server then answers.
  if (isLive && link === L.REPLACED)
    return (
      <LiveNotice
        icon={MonitorSmartphone}
        title={t("link.replacedTitle")}
        body={t("link.replacedBody")}
        action={{ label: t("link.useHere"), onClick: onUseHere }}
      />
    );
  if (isLive && link === L.REMOVED)
    return (
      <LiveNotice
        icon={LogOut}
        title={t("notice.removedTitle")}
        body={t("notice.removedBody")}
        action={back}
      />
    );
  if (isLive && link === L.FULL)
    return (
      <LiveNotice
        icon={Users}
        title={t("notice.fullTitle")}
        body={t("notice.fullBody", { max: LIVE_LIMITS.MAX_PLAYERS })}
        action={back}
      />
    );
  if (isLive && link === L.OFF)
    return <LiveNotice icon={Gamepad2} title={tClosed("title")} body={tClosed("exams")} action={back} />;
  const isMissing = isMissingResource(query.error) || (isLive && link === L.GONE);
  if (isMissing)
    return (
      <LiveNotice
        icon={Gamepad2}
        title={t("notice.missingTitle")}
        body={t("notice.missingBody")}
        action={back}
      />
    );
  if (query.error && !room)
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas p-4">
        <ErrorState
          title={t("errors.loadFailed")}
          description={getApiErrorMessage(query.error, tRoot, { codeMessages: LIVE_ERROR_MESSAGES })}
          retryLabel={tRoot("common.actions.retry")}
          onRetry={() => void query.refetch()}
        />
      </main>
    );
  if (!room)
    return (
      <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-canvas p-4">
        <ColorBlocks />
        <p role="status" className="relative flex items-center gap-3 text-lg font-medium">
          <Spinner size="md" />
          {t("link.joining")}
        </p>
      </main>
    );
  return (
    <>
      {children(room)}
      {isLive && link === L.CONNECTING ? (
        <p
          role="alert"
          className="fixed inset-x-4 top-4 z-toast mx-auto flex w-fit max-w-full items-center gap-3 rounded-card border border-border bg-warning-subtle px-4 py-3 font-medium text-warning"
        >
          <Icon icon={WifiOff} size="md" />
          {t("link.lost")}
        </p>
      ) : null}
    </>
  );
}
