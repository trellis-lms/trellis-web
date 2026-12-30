"use client";

import { CircleUserRound, LogIn, LogOut } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useLogout, useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { EventType, track } from "@/shared/lib/analytics";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { EnterAppButton } from "./EnterAppButton";
import { LazyFeedbackButton } from "@/features/feedback/shared/LazyFeedbackButton";
import { Skeleton } from "@astryxdesign/core/Skeleton";

/** Header area: sign-in link when signed out; account, admin (if permitted) and sign-out when in. */
export function AuthMenu() {
  const t = useTranslations("common.nav");
  const tAuth = useTranslations("auth");
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  const { logout, signOut } = useSiteSignOut();

  if (!hydrated) return <Skeleton className="h-8 w-24" />;
  if (!signedIn) {
    return (
      <div className="flex items-center gap-2">
        {/* A phone row has no room for two labelled buttons: sign-in is an icon, register is in the menu. */}
        <Button
          variant="primary"
          size="sm"
          isIconOnly
          className="sm:hidden"
          icon={<Icon icon={LogIn} size="sm" />}
          href={AUTH_ROUTES.login}
          label={t("signIn")}
        />
        <Button
          variant="secondary"
          size="sm"
          className="hidden sm:inline-flex"
          href={AUTH_ROUTES.register}
          label={tAuth("register.title")}
        />
        <Button
          className="hidden sm:inline-flex"
          variant="primary"
          size="sm"
          icon={<Icon icon={LogIn} size="sm" />}
          href={AUTH_ROUTES.login}
          label={t("signIn")}
        />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-1">
      <EnterAppButton />
      {/* A phone row holds the way into the app only; the rest is in the menu. */}
      <div className="hidden min-w-0 items-center gap-1 sm:flex">
        <LazyFeedbackButton isIconOnly />
        <Button
          variant="ghost"
          size="sm"
          href={AUTH_ROUTES.account}
          className="max-w-48 xl:max-w-28 2xl:max-w-48"
          label={me.data?.displayName ?? t("account")}
        />
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          onClick={signOut}
          isLoading={logout.isPending}
          icon={<Icon icon={LogOut} size="sm" />}
          label={t("signOut")}
        />
      </div>
    </div>
  );
}

/** The signed-in actions the header has no room for on a phone, listed in its menu. */
export function AuthMenuEntries() {
  const t = useTranslations("common.nav");
  const { signedIn } = useSession();
  const { logout, signOut } = useSiteSignOut();
  if (!signedIn) return null;
  return (
    <div className="mt-2 flex flex-col items-start gap-1 sm:hidden">
      <Button
        variant="ghost"
        size="sm"
        href={AUTH_ROUTES.account}
        icon={<Icon icon={CircleUserRound} size="sm" />}
        label={t("account")}
      />
      <LazyFeedbackButton />
      <Button
        variant="ghost"
        size="sm"
        onClick={signOut}
        isLoading={logout.isPending}
        icon={<Icon icon={LogOut} size="sm" />}
        label={t("signOut")}
      />
    </div>
  );
}

function useSiteSignOut() {
  const logout = useLogout();
  const router = useRouter();
  const signOut = () => {
    track({ type: EventType.LoggedOut });
    logout.mutate(undefined, { onSettled: () => router.replace(SITE_ROUTES.home) });
  };
  return { logout, signOut };
}
