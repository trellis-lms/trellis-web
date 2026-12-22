"use client";

import { Selector } from "@astryxdesign/core/Selector";
import { useTranslations } from "next-intl";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { SEED_USERS } from "@/mocks/auth.seed";
import { replaceMockSessionElsewhere, switchMockUser } from "@/mocks/mockSession";
import { getQueryClient } from "@/shared/api/queryClient";
import { cn } from "@/ui/lib/cn";

const GUEST = "guest";
const ELSEWHERE = "elsewhere";

/** Mock builds only, in the header next to the language picker: switches between the sample accounts so each permission set can be reviewed. */
export function MockUserSwitcher({ className }: { className?: string }) {
  const t = useTranslations("common.mockUser");
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  if (!hydrated) return null;

  const onChange = (id: string) => {
    if (id === ELSEWHERE) {
      replaceMockSessionElsewhere();
      // Asks the server again at once, as the next click on a real screen would.
      void getQueryClient().refetchQueries();
      return;
    }
    const user = SEED_USERS.find((candidate) => candidate.id === id);
    // Swapped in one step: signing out first would make the route guard redirect to sign-in.
    switchMockUser(user);
    if (user) void getQueryClient().resetQueries();
  };

  const options = [
    ...SEED_USERS.map((user) => ({
      value: user.id,
      label: t("option", { name: user.displayName, role: t(`roles.${roleKey(user.id)}`) }),
    })),
    { value: GUEST, label: t("guest") },
    ...(signedIn ? [{ value: ELSEWHERE, label: t("elsewhere") }] : []),
  ];

  return (
    <span className={cn("block w-52 shrink-0", className)}>
      <Selector
        label={t("label")}
        isLabelHidden
        size="sm"
        options={options}
        value={signedIn ? (me.data?.id ?? "") : GUEST}
        onChange={onChange}
      />
    </span>
  );
}

function roleKey(id: string): "admin" | "staff" | "member" {
  if (id === ACCOUNT_PREVIEW_USER_IDS.ADMIN) return "admin";
  return id === ACCOUNT_PREVIEW_USER_IDS.STAFF ? "staff" : "member";
}
