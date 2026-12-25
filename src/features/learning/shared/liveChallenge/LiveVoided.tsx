"use client";
import { useTranslations } from "next-intl";

/** The server restarted while the question was open, so nobody gains or loses by it. */
export function LiveVoided() {
  const t = useTranslations("liveChallenge.question");
  return (
    <p role="status" className="relative rounded-card bg-warning-subtle p-4 font-medium text-warning">
      {t("voided")}
    </p>
  );
}
