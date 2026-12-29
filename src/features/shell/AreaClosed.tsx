"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { useSession } from "@/entities/auth/auth.session";
import type { AreaSwitch } from "@/shared/lib/featureFlags";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { useLandingHref } from "./useEntryHref";

/** What stands where a screen of a switched-off area would be: not an error, nothing to retry. */
export function AreaClosed({ area }: { area: AreaSwitch }) {
  const t = useTranslations("shell.closed");
  const { signedIn } = useSession();
  const landing = useLandingHref();
  return (
    <div className="flex min-w-0 flex-1 items-center justify-center p-6">
      <EmptyState
        title={t("title")}
        description={t(area)}
        actions={<Button variant="primary" label={t("home")} href={signedIn ? landing : SITE_ROUTES.home} />}
      />
    </div>
  );
}
