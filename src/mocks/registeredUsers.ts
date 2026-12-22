import { PERMISSIONS } from "@/entities/auth/auth.constants";
import type { RegisterPayload } from "@/entities/auth/auth.types";
import { SEED_USERS, type SeedUser } from "./auth.seed";

/** Kept in the browser so an account made on the sign-up page can sign in after a reload. */
const STORAGE_KEY = "trellis.mockAccounts";
const ID_PREFIX = "u-new-";
/** What a new account gets: it studies; teaching is granted by an administrator. */
const NEW_USER_PERMISSIONS = [PERMISSIONS.NOTIFICATION_READ, PERMISSIONS.VIDEO_STUDY_USE];

function readRegistered(): SeedUser[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(stored) ? (stored as SeedUser[]) : [];
  } catch {
    return [];
  }
}

export function mockUsers(): readonly SeedUser[] {
  return [...SEED_USERS, ...readRegistered()];
}

export function registerMockUser({ email, displayName, password }: RegisterPayload): void {
  const registered = readRegistered();
  const user: SeedUser = {
    id: `${ID_PREFIX}${registered.length + 1}`,
    email: email.trim().toLowerCase(),
    password,
    displayName: displayName.trim(),
    permissions: [...NEW_USER_PERMISSIONS],
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...registered, user]));
}
