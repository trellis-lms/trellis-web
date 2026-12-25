"use client";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { mediaKeys } from "@/entities/media/media.queries";
import { LIVE_IN, LIVE_LINK_TIMING, LIVE_OUT, LIVE_REFUSALS } from "./liveChallenge.api.constants";
import type { LiveHostStep, LivePictureDto, LiveServerMessage } from "./liveChallenge.api.types";
import { createLiveLink, LINK_STATES, type LinkState } from "./liveChallenge.link";
import { afterMessage, withPending, type LiveRoomState } from "./liveChallenge.room";
import { liveChallengeKeys } from "./liveChallenge.queries";

type Connection = { link: LinkState; room: LiveRoomState | null };
const IDLE: Connection = { link: LINK_STATES.CONNECTING, room: null };

/**
 * The pictures a message brings. Their links go where the exam pictures look for theirs, and the
 * browser fetches them now, so a picture is there when its question is.
 */
function picturesIn(message: LiveServerMessage): readonly LivePictureDto[] {
  switch (message.type) {
    case LIVE_IN.SNAPSHOT:
      return [message.data.prepare, message.data.question, message.data.closed].flatMap(
        (part) => part?.pictures ?? [],
      );
    case LIVE_IN.PREPARE:
    case LIVE_IN.OPEN:
      return message.data.pictures;
    case LIVE_IN.CLOSED:
      return [...message.data.pictures, ...message.data.nextPictures];
    default:
      return [];
  }
}

function createLiveRoomStore(roomId: string, queryClient: QueryClient) {
  let value = IDLE;
  let resend: number | undefined;
  const listeners = new Set<() => void>();
  const loaded = new Set<string>();

  function change(next: Partial<Connection>) {
    value = { ...value, ...next };
    listeners.forEach((listener) => listener());
  }
  function sendPending() {
    const { room } = value;
    if (room?.pending)
      link.send({
        type: LIVE_OUT.ANSWER,
        data: { position: room.pending.position, choices: [...room.pending.choices] },
      });
  }
  function onMessage(message: LiveServerMessage) {
    for (const { ref, url, expiresAt } of picturesIn(message)) {
      queryClient.setQueryData(mediaKeys.url(ref), { url, expiresAt });
      if (!loaded.has(url)) new Image().src = url;
      loaded.add(url);
    }
    change({ room: afterMessage(value.room, message, Date.now()) });
    if (message.type === LIVE_IN.SNAPSHOT) sendPending();
    if (message.type === LIVE_IN.REFUSED && message.data.reason === LIVE_REFUSALS.NOT_STORED) {
      window.clearTimeout(resend);
      resend = window.setTimeout(sendPending, LIVE_LINK_TIMING.RESEND_MS);
    }
    if (message.type === LIVE_IN.FINISHED)
      void queryClient.invalidateQueries({ queryKey: liveChallengeKeys.all });
  }
  const link = createLiveLink(roomId, {
    onMessage,
    onState(state) {
      change({ link: state });
      // The room ended while this page was away: the stored result takes over.
      if (state === LINK_STATES.OVER) void queryClient.invalidateQueries({ queryKey: liveChallengeKeys.all });
    },
  });

  /** Every command names the step it was given on, so a late or doubled click changes nothing. */
  function host(type: LiveHostStep) {
    const { room } = value;
    if (room) link.send({ type, data: { phase: room.phase, position: room.position } });
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read: () => value,
    start: link.start,
    stop() {
      window.clearTimeout(resend);
      link.stop();
    },
    host,
    removePlayer(playerId: string) {
      const { room } = value;
      if (room)
        link.send({
          type: LIVE_OUT.REMOVE_PLAYER,
          data: { phase: room.phase, position: room.position, playerId },
        });
    },
    answer(choices: readonly string[]) {
      const { room } = value;
      if (!room || room.stored || room.pending) return;
      change({ room: withPending(room, choices) });
      sendPending();
    },
  };
}

/** The live connection of one room, open while `isWanted`. */
export function useLiveRoom(roomId: string, isWanted: boolean) {
  const queryClient = useQueryClient();
  const store = useMemo(() => createLiveRoomStore(roomId, queryClient), [roomId, queryClient]);
  const connection = useSyncExternalStore(store.subscribe, store.read, () => IDLE);
  useEffect(() => {
    if (!isWanted) return;
    store.start();
    return store.stop;
  }, [store, isWanted]);
  return { ...connection, store };
}
export type LiveRoomStore = ReturnType<typeof createLiveRoomStore>;
