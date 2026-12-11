import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
/** Explicit developer-fixture mapping; native personal classes always retain their account IDs. */
export const INSTITUTIONAL_LEARNER_IDS: Readonly<Record<string, string>> = {
  [ACCOUNT_PREVIEW_USER_IDS.MEMBER]: "1002",
};
