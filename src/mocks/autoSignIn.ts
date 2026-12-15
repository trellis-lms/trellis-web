import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { SEED_USERS } from "./auth.seed";
import { readMockSession, switchMockUser } from "./mockSession";

/** Keeps an existing session, so signing in as another sample account still works. */
export function signInSampleAdmin(): void {
  const admin = SEED_USERS.find((user) => user.id === ACCOUNT_PREVIEW_USER_IDS.ADMIN);
  if (admin && !readMockSession()) switchMockUser(admin);
}
