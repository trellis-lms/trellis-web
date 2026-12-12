"use client";

import { Selector } from "@astryxdesign/core/Selector";
import { useTranslations } from "next-intl";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { useMe } from "@/entities/auth/auth.queries";
import { setTokens, useSession } from "@/entities/auth/auth.session";
import { SEED_USERS } from "@/mocks/auth.seed";
import { issueTokens } from "@/mocks/guard";
import { getQueryClient } from "@/shared/api/queryClient";

const GUEST = "guest";

/** Mock builds only: switches between the sample accounts so each permission set can be reviewed. */
export function MockUserSwitcher() {
  const t = useTranslations("common.mockUser");
  const { tokens, hydrated } = useSession();
  const me = useMe();
  if (!hydrated) return null;

  const onChange = (id: string) => {
    const user = SEED_USERS.find((candidate) => candidate.id === id);
    // Swapped in one step: signing out first would make the route guard redirect to sign-in.
    setTokens(user ? issueTokens(user) : null);
    if (user) void getQueryClient().resetQueries();
  };

  const options = [
    ...SEED_USERS.map((user) => ({
      value: user.id,
      label: t("option", { name: user.displayName, role: t(`roles.${roleKey(user.id)}`) }),
    })),
    { value: GUEST, label: t("guest") },
  ];

  return (
    <aside className="fixed bottom-3 left-3 z-toast max-w-64 rounded-card border border-border bg-surface p-1">
      <Selector
        label={t("label")}
        isLabelHidden
        size="sm"
        options={options}
        value={tokens ? (me.data?.id ?? "") : GUEST}
        onChange={onChange}
      />
    </aside>
  );
}

function roleKey(id: string): "admin" | "staff" | "member" {
  if (id === ACCOUNT_PREVIEW_USER_IDS.ADMIN) return "admin";
  return id === ACCOUNT_PREVIEW_USER_IDS.STAFF ? "staff" : "member";
}
