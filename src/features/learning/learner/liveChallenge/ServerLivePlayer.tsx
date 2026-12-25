"use client";
import { useTranslations } from "next-intl";
import { WIRE_PHASES } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import { useMyLiveChallenge } from "@/entities/liveChallenge/liveChallenge.queries";
import { finishedPlayerRoom, playerRoomOf } from "@/entities/liveChallenge/liveChallenge.room";
import { useLiveClock } from "@/entities/liveChallenge/useLiveClock";
import { useLiveRoom } from "@/entities/liveChallenge/useLiveRoom";
import { LiveRoomGate } from "@/features/learning/shared/liveChallenge/LiveRoomGate";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { LivePlayer } from "./LivePlayer";

const OPEN = "OPEN";

/** Opening the page takes a seat; the seat stays this student's when the connection drops. */
export function ServerLivePlayer({ roomId }: { roomId: string }) {
  const t = useTranslations("liveChallenge.play");
  const query = useMyLiveChallenge(roomId);
  const head = query.data?.challenge,
    result = query.data?.result,
    isLive = head?.state === OPEN;
  const { link, room, store } = useLiveRoom(roomId, isLive);
  const now = useLiveClock(isLive);
  // Whoever saw the end keeps the class board they were shown; the stored result has none.
  const sawEnd = room !== null && WIRE_PHASES[room.phase] === P.FINISHED;
  const shown = !head
    ? null
    : room && (isLive || sawEnd)
      ? playerRoomOf(head, room, result)
      : isLive
        ? null
        : finishedPlayerRoom(head, result);
  return (
    <LiveRoomGate
      query={query}
      room={shown}
      isLive={isLive && !sawEnd}
      link={link}
      onUseHere={store.start}
      back={{
        label: t("back"),
        href: head ? LEARNING_ROUTES.classDetail(head.classId) : LEARNING_ROUTES.myClasses,
      }}
    >
      {(current) => (
        <LivePlayer
          room={current}
          now={now}
          actions={{ answer: (_position, choices) => store.answer(choices) }}
        />
      )}
    </LiveRoomGate>
  );
}
