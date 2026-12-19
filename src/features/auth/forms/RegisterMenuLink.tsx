"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useSession } from "@/entities/auth/auth.session";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";

/** The register action of the phone menu, where the header row has no room for it. */
export function RegisterMenuLink({ className }: { className?: string }) {
  const t = useTranslations("auth");
  const { signedIn, hydrated } = useSession();
  if (!hydrated || signedIn) return null;
  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      href={AUTH_ROUTES.register}
      label={t("register.title")}
    />
  );
}
