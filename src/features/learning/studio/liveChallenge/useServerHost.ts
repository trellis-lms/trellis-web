"use client";
import { LIVE_OUT } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { useLiveChallenge } from "@/entities/liveChallenge/liveChallenge.queries";
import { finishedHostRoom, hostRoomOf } from "@/entities/liveChallenge/liveChallenge.room";
import type { LiveHostActions } from "@/entities/liveChallenge/liveChallenge.types";
import { useLiveClock } from "@/entities/liveChallenge/useLiveClock";
import { useLiveRoom } from "@/entities/liveChallenge/useLiveRoom";

const OPEN = "OPEN";

/** The teacher's side of a room on the server, for the control page and the projector. */
export function useServerHost(roomId: string) {
  const query = useLiveChallenge(roomId);
  const head = query.data?.challenge,
    isLive = head?.state === OPEN;
  const { link, room, store } = useLiveRoom(roomId, isLive);
  const now = useLiveClock(isLive);
  const actions: LiveHostActions = {
    start: () => store.host(LIVE_OUT.START),
    next: () => store.host(LIVE_OUT.NEXT),
    closeQuestion: () => store.host(LIVE_OUT.CLOSE_QUESTION),
    setPaused: (isPaused) => store.host(isPaused ? LIVE_OUT.PAUSE : LIVE_OUT.RESUME),
    finish: () => store.host(LIVE_OUT.FINISH),
    cancel: () => store.host(LIVE_OUT.FINISH),
    removePlayer: store.removePlayer,
  };
  return {
    query,
    link,
    isLive,
    now,
    actions,
    onUseHere: store.start,
    room: !head
      ? null
      : !isLive
        ? finishedHostRoom(head, query.data?.results)
        : room && hostRoomOf(head, room),
  };
}
