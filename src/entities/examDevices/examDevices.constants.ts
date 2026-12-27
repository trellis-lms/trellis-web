import type { DeviceEventKind, ExamLockState } from "./examDevices.types";

export const EXAM_DEVICES_API = {
  EVENTS: "/api/exam-devices/events",
  LOCKS: "/api/exam-devices/locks",
} as const;

export const DEVICE_PAGE_SIZE = 10;
export const DEVICE_SEARCH_DEBOUNCE_MS = 300;

export const DEVICE_VIEWS = { LOCKS: "locks", EVENTS: "events" } as const;
export type DeviceView = (typeof DEVICE_VIEWS)[keyof typeof DEVICE_VIEWS];

export const DEVICE_EVENT_KINDS = {
  DEVICE_IN_USE: "DEVICE_IN_USE",
  MISMATCH: "MISMATCH",
  SESSION_REBOUND: "SESSION_REBOUND",
  RECOVERY_GRANTED: "RECOVERY_GRANTED",
  RECOVERED: "RECOVERED",
} as const satisfies Record<DeviceEventKind, DeviceEventKind>;

export const LOCK_STATES = {
  LOCKED: "LOCKED",
  RECOVERY_PENDING: "RECOVERY_PENDING",
} as const satisfies Record<ExamLockState, ExamLockState>;

/** The filters in the address. Prefixed: the round page keeps its own participant filters there too. */
export const DEVICE_QUERY = {
  VIEW: "deviceView",
  PERSON: "devicePerson",
  ROUND: "deviceRound",
  KIND: "deviceKind",
  FROM: "deviceFrom",
  TO: "deviceTo",
} as const;
export type DeviceQueryName = (typeof DEVICE_QUERY)[keyof typeof DEVICE_QUERY];
