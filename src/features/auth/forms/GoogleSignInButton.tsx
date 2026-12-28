"use client";

import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuthMethods } from "@/entities/appConfig/appConfig.queries";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { OAUTH_PARAMS } from "@/entities/auth/oauth.constants";
import { REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { toQueryString } from "@/shared/lib/url";

const GOOGLE_MARK = "/images/brand/google-g.svg";
const GOOGLE_MARK_SIZE = 18;

type GoogleSignInButtonProps = {
  /** Checked same-origin path to return to; null for the usual landing. */
  redirect: string | null;
  /** False where no other form stands above the button to separate it from. */
  isSeparated?: boolean;
};

/** "Continue with Google"; renders nothing while the administrator has Google sign-in off. */
export function GoogleSignInButton({ redirect, isSeparated = true }: GoogleSignInButtonProps) {
  const t = useTranslations("auth.google");
  const locale = useLocale();
  const { google } = useAuthMethods();
  const [isLeaving, setIsLeaving] = useState(false);

  // The back button restores this page from the browser's cache as it was left: still busy.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) setIsLeaving(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  if (!google) return null;

  // A full navigation, not a router push: the route answers with a redirect to another site.
  const start = () => {
    setIsLeaving(true);
    const query = toQueryString({ [OAUTH_PARAMS.LOCALE]: locale, [REDIRECT_PARAM]: redirect });
    // The target is an API route, not a page: the router cannot follow it.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${AUTH_API.OAUTH_START}${query}`);
  };

  return (
    <div className="flex flex-col gap-4">
      {isSeparated ? <Divider label={t("or")} /> : null}
      <Button
        variant="secondary"
        type="button"
        size="lg"
        label={t("continue")}
        icon={<Image src={GOOGLE_MARK} alt="" width={GOOGLE_MARK_SIZE} height={GOOGLE_MARK_SIZE} />}
        isLoading={isLeaving}
        onClick={start}
        className="w-full"
      />
    </div>
  );
}
