"use client";
/**
 * Keeps the sample rooms in localStorage, so the teacher's page, the projector and a student's page
 * play the same room from different tabs. The `storage` event stands in for the socket.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import type { SampleRoom } from "./liveChallenge.sample";

const STORAGE_KEY = "trellis.liveChallenge.sample.v2";
/** Fine enough for an answer count that climbs; the timer ring itself is drawn by the browser. */
const TICK_MS = 200;
const NO_ROOMS: readonly SampleRoom[] = [];

const listeners = new Set<() => void>();
let cache: { raw: string | null; rooms: readonly SampleRoom[] } = { raw: null, rooms: NO_ROOMS };

export function readRooms(): readonly SampleRoom[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cache.raw) cache = { raw, rooms: raw ? (JSON.parse(raw) as SampleRoom[]) : NO_ROOMS };
  } catch {
    // Blocked storage or a corrupt entry: the sample starts without rooms.
  }
  return cache.rooms;
}
function writeRooms(rooms: readonly SampleRoom[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // Quota exceeded or storage blocked: the room cannot be shared between tabs.
  }
  listeners.forEach((listener) => listener());
}
export const addRoom = (room: SampleRoom) => writeRooms([room, ...readRooms()]);
export function changeRoom(roomId: string, change: (room: SampleRoom, now: number) => SampleRoom) {
  const rooms = readRooms(),
    current = rooms.find((room) => room.id === roomId);
  const next = current && change(current, Date.now());
  if (next && next !== current) writeRooms(rooms.map((room) => (room === current ? next : room)));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
export const useSampleRooms = () => useSyncExternalStore(subscribe, readRooms, () => NO_ROOMS);

/** The room and the moment to show it at; the clock runs only while the room is being played. */
export function useSampleRoom(roomId: string) {
  const room = useSampleRooms().find((item) => item.id === roomId);
  const [now, setNow] = useState(() => Date.now());
  const isRunning = Boolean(room && room.finishedAt === null && room.cancelledAt === null);
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [isRunning]);
  return { room, now };
}
