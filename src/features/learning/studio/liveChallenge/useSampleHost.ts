"use client";
import { useEffect } from "react";
import {
  closeNow,
  finishRoom,
  hostView,
  moveOnWhenDue,
  openNext,
  removePlayer,
  setPaused,
} from "@/entities/liveChallenge/liveChallenge.sample";
import { changeRoom, useSampleRoom } from "@/entities/liveChallenge/liveChallenge.sampleStore";
import type { LiveHostActions } from "@/entities/liveChallenge/liveChallenge.types";

/** The teacher's side of a sample room, for the control page and the projector. */
export function useSampleHost(roomId: string) {
  const { room, now } = useSampleRoom(roomId);
  const view = room ? hostView(room, now) : null,
    isDue = view !== null && view.nextAt !== null && now >= view.nextAt;
  // Stands in for the server's own timer, which moves the room on whoever is watching.
  useEffect(() => {
    if (isDue) changeRoom(roomId, moveOnWhenDue);
  }, [isDue, roomId]);
  const actions: LiveHostActions = {
    start: (step) => changeRoom(roomId, (current, at) => openNext(current, step, at)),
    next: (step) => changeRoom(roomId, (current, at) => openNext(current, step, at)),
    closeQuestion: (step) => changeRoom(roomId, (current, at) => closeNow(current, step, at)),
    setPaused: (isPaused) => changeRoom(roomId, (current, at) => setPaused(current, isPaused, at)),
    finish: () => changeRoom(roomId, finishRoom),
    cancel: () => changeRoom(roomId, finishRoom),
    removePlayer: (playerId) => changeRoom(roomId, (current) => removePlayer(current, playerId)),
  };
  return { room: view, now, actions };
}
