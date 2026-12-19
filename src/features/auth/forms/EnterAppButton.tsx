"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { useSession } from "@/entities/auth/auth.session";
import { useLandingHref } from "@/features/shell/useEntryHref";

/** The signed-in visitor's way from the public site into the app: the first open area. */
export function EnterAppButton({ className }: { className?: string }) {
  const t = useTranslations("common.nav");
  const { signedIn } = useSession();
  const landing = useLandingHref();
  if (!signedIn) return null;
  return <Button variant="primary" size="sm" className={className} href={landing} label={t("enterApp")} />;
}
