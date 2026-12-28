/**
 * One player's or teacher's connection to a live room. It asks for a ticket, opens the socket and,
 * when the connection drops, comes back by itself: every connection starts with a full snapshot, so
 * nothing has to be replayed.
 */
import { ApiError, isFeatureDisabled } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { liveChallengeApi } from "./liveChallenge.api";
import {
  LIVE_CLOSE_CODES as CLOSE,
  LIVE_ERROR_CODES as E,
  LIVE_IN,
  LIVE_LINK_TIMING as T,
  LIVE_OUT,
  LIVE_REMOVALS,
  LIVE_SUBPROTOCOL,
} from "./liveChallenge.api.constants";
import type { LiveClientMessage, LiveServerMessage } from "./liveChallenge.api.types";

export const LINK_STATES = {
  /** On the way in, or on the way back after a drop. */
  CONNECTING: "connecting",
  OPEN: "open",
  /** The same person opened the room somewhere else; coming back is their decision. */
  REPLACED: "replaced",
  REMOVED: "removed",
  FULL: "full",
  OVER: "over",
  /** No such room for this person. */
  GONE: "gone",
  /** Live challenges are switched off on the server. */
  OFF: "off",
} as const;
export type LinkState = (typeof LINK_STATES)[keyof typeof LINK_STATES];

const REFUSED_FOR_GOOD: readonly number[] = [
  HTTP_STATUS.UNAUTHORIZED,
  HTTP_STATUS.FORBIDDEN,
  HTTP_STATUS.NOT_FOUND,
];
const DOUBLE = 2;

type Listener = { onState: (state: LinkState) => void; onMessage: (message: LiveServerMessage) => void };

export function createLiveLink(roomId: string, { onState, onMessage }: Listener) {
  let socket: WebSocket | null = null;
  /** Rises with every start, stop and try, so an answer that comes too late is ignored. */
  let turn = 0;
  let failures = 0;
  let heardAt = 0;
  let isWanted = false;
  /** The server says why before it closes. */
  let isFull = false;
  let retry: number | undefined;
  let wake: number | undefined;
  let heartbeat: number | undefined;

  const isOpen = () => socket?.readyState === WebSocket.OPEN;

  function send(message: LiveClientMessage): boolean {
    if (!isOpen()) return false;
    socket?.send(JSON.stringify(message));
    return true;
  }
  const ping = () => send({ type: LIVE_OUT.PING, data: { sentAt: Date.now() } });

  /** Lets go of the socket without waiting for its goodbye, which a dead network never brings. */
  function drop() {
    turn += 1;
    window.clearTimeout(retry);
    window.clearTimeout(wake);
    retry = undefined;
    const old = socket;
    socket = null;
    old?.close();
  }
  function rest(state: LinkState) {
    drop();
    isWanted = false;
    onState(state);
  }
  function comeBack(spreadMs?: number) {
    drop();
    onState(LINK_STATES.CONNECTING);
    const wait =
      spreadMs ??
      Math.min(T.RETRY_MAX_MS, T.RETRY_FIRST_MS * DOUBLE ** failures) * (failures ? 1 : Math.random());
    failures += 1;
    retry = window.setTimeout(() => void connect(), wait);
  }

  async function connect() {
    drop();
    const mine = turn;
    onState(LINK_STATES.CONNECTING);
    let ticket;
    try {
      ticket = await liveChallengeApi.ticket(roomId);
    } catch (error) {
      if (mine !== turn) return;
      if (ApiError.is(error, E.OVER)) rest(LINK_STATES.OVER);
      else if (ApiError.is(error, E.FULL)) rest(LINK_STATES.FULL);
      else if (isFeatureDisabled(error)) rest(LINK_STATES.OFF);
      else if (ApiError.is(error) && REFUSED_FOR_GOOD.includes(error.status)) rest(LINK_STATES.GONE);
      else comeBack();
      return;
    }
    if (mine !== turn) return;

    const next = new WebSocket(ticket.url, [LIVE_SUBPROTOCOL, ticket.ticket]);
    socket = next;
    heardAt = Date.now();
    next.onmessage = (event: MessageEvent<string>) => {
      if (socket !== next) return;
      heardAt = Date.now();
      const message = JSON.parse(event.data) as LiveServerMessage;
      if (message.type === LIVE_IN.SNAPSHOT) {
        failures = 0;
        onState(LINK_STATES.OPEN);
        ping();
      }
      if (message.type === LIVE_IN.REMOVED) isFull = message.data.reason === LIVE_REMOVALS.ROOM_FULL;
      onMessage(message);
    };
    next.onclose = ({ code }) => {
      if (socket !== next) return;
      if (code === CLOSE.REPLACED) rest(LINK_STATES.REPLACED);
      else if (code === CLOSE.REMOVED) rest(isFull ? LINK_STATES.FULL : LINK_STATES.REMOVED);
      else if (code === CLOSE.ROOM_OVER) rest(LINK_STATES.OVER);
      else comeBack(code === CLOSE.RESTART ? Math.random() * T.RETRY_MAX_MS : undefined);
    };
  }

  /** The page is looked at again, or the network is back: do not wait for a timer to notice. */
  function onWake() {
    if (!isWanted || document.visibilityState === "hidden") return;
    if (!isOpen()) {
      if (retry !== undefined) void connect();
      return;
    }
    const askedAt = Date.now();
    ping();
    window.clearTimeout(wake);
    wake = window.setTimeout(() => {
      if (heardAt < askedAt) void connect();
    }, T.WAKE_MS);
  }

  function start() {
    // Also the way back in after the room was opened elsewhere.
    if (isWanted) return;
    isWanted = true;
    failures = 0;
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onWake);
    window.clearInterval(heartbeat);
    heartbeat = window.setInterval(() => {
      if (!isOpen()) return;
      if (Date.now() - heardAt > T.SILENT_MS) void connect();
      else ping();
    }, T.PING_MS);
    void connect();
  }
  function stop() {
    isWanted = false;
    window.removeEventListener("online", onWake);
    document.removeEventListener("visibilitychange", onWake);
    window.clearInterval(heartbeat);
    drop();
  }
  return { start, stop, send };
}
export type LiveLink = ReturnType<typeof createLiveLink>;
