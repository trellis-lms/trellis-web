"use client";
import { useSyncExternalStore } from "react";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import type { AuthUser } from "@/entities/auth/auth.types";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";
import {
  MAINTENANCE_STORAGE_KEY,
  MAINTENANCE_ERRORS as E,
  MAINTENANCE_ACTIONS as A,
  MAINTENANCE_LIMITS as L,
} from "./maintenance.constants";
export type MaintenanceConfig = { enabled: boolean; title: string; message: string };
export type MaintenanceEntry = { action: (typeof A)[keyof typeof A]; at: string; revision: number };
export type MaintenanceSnapshot = MaintenanceConfig & {
  revision: number;
  history: MaintenanceEntry[];
  unavailable?: boolean;
};
const EMPTY: MaintenanceSnapshot = { enabled: false, title: "", message: "", revision: 0, history: [] };
const UNAVAILABLE: MaintenanceSnapshot = { ...EMPTY, enabled: true, unavailable: true };
const listeners = new Set<() => void>();
let snapshot: MaintenanceSnapshot | null = null;
export function isMaintenanceAdmin(user?: AuthUser): boolean {
  return mockedDomains().has(MOCK_DOMAIN.AUTH) && user?.id === ACCOUNT_PREVIEW_USER_IDS.ADMIN;
}
function valid(value: unknown): value is MaintenanceSnapshot {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.enabled === "boolean" &&
    typeof row.title === "string" &&
    row.title.length <= L.TITLE &&
    typeof row.message === "string" &&
    row.message.length <= L.MESSAGE &&
    (!row.enabled || Boolean(row.message.trim())) &&
    Number.isSafeInteger(row.revision) &&
    Number(row.revision) >= 0 &&
    Array.isArray(row.history) &&
    row.history.length <= L.HISTORY &&
    row.history.every((entry: unknown) => {
      if (!entry || typeof entry !== "object") return false;
      const event = entry as Record<string, unknown>;
      return (
        Object.values<string>(A).includes(String(event.action)) &&
        typeof event.at === "string" &&
        Number.isFinite(Date.parse(event.at)) &&
        Number.isSafeInteger(event.revision)
      );
    })
  );
}
function read(): MaintenanceSnapshot {
  const raw = window.localStorage.getItem(MAINTENANCE_STORAGE_KEY);
  if (!raw) return EMPTY;
  const parsed: unknown = JSON.parse(raw);
  return valid(parsed) ? { ...parsed, unavailable: false } : UNAVAILABLE;
}
function emit(next: MaintenanceSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
export function refreshMaintenancePreview() {
  try {
    emit(read());
  } catch {
    emit(UNAVAILABLE);
  }
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (snapshot === null) refreshMaintenancePreview();
  const storage = (event: StorageEvent) => {
    if (event.key === MAINTENANCE_STORAGE_KEY || event.key === null) refreshMaintenancePreview();
  };
  window.addEventListener("storage", storage);
  window.addEventListener("focus", refreshMaintenancePreview);
  window.addEventListener("pageshow", refreshMaintenancePreview);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", storage);
    window.removeEventListener("focus", refreshMaintenancePreview);
    window.removeEventListener("pageshow", refreshMaintenancePreview);
  };
}
/** Browser-local mock only; a runtime service must replace both persistence and access checks. */
export function saveMaintenancePreview(
  config: MaintenanceConfig,
  expectedRevision: number,
  user?: AuthUser,
): { ok: true } | { ok: false; error: (typeof E)[keyof typeof E] } {
  if (!isMaintenanceAdmin(user)) return { ok: false, error: E.FORBIDDEN };
  if (
    config.title.length > L.TITLE ||
    config.message.length > L.MESSAGE ||
    (config.enabled && !config.message.trim())
  )
    return { ok: false, error: E.REQUIRED };
  try {
    const current = read();
    if (current.revision !== expectedRevision) {
      emit(current);
      return { ok: false, error: E.CONFLICT };
    }
    const revision = current.revision + 1;
    const action = current.enabled === config.enabled ? A.UPDATED : config.enabled ? A.ENABLED : A.DISABLED;
    const next: MaintenanceSnapshot = {
      ...config,
      title: config.title.trim(),
      message: config.message.trim(),
      revision,
      history: [{ action, at: new Date().toISOString(), revision }, ...current.history].slice(0, L.HISTORY),
    };
    window.localStorage.setItem(MAINTENANCE_STORAGE_KEY, JSON.stringify(next));
    emit(next);
    return { ok: true };
  } catch {
    return { ok: false, error: E.STORAGE };
  }
}
export function useMaintenancePreview() {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => null,
  );
}
