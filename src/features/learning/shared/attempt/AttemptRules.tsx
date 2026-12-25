"use client";
import { useTranslations } from "next-intl";

export type AttemptRulesOf = {
  durationMinutes?: number | undefined;
  closesAt?: string | undefined;
  maxAttempts?: number | undefined;
  requireFullScreen?: boolean | undefined;
  leaveLimit?: number | undefined;
  releaseAtHandIn?: boolean | undefined;
};

/** What a taker must know before the first start. */
export function AttemptRules({ rules }: { rules: AttemptRulesOf }) {
  const t = useTranslations("examRounds.attempt.rules");
  const lines = [
    rules.durationMinutes ? t("duration", { count: rules.durationMinutes }) : t("noDuration"),
    ...(rules.closesAt ? [t("closing")] : []),
    rules.maxAttempts ? t("attempts", { count: rules.maxAttempts }) : t("manyAttempts"),
    ...(rules.requireFullScreen ? [t("fullScreen")] : []),
    ...(rules.leaveLimit ? [t("leaveLimit", { count: rules.leaveLimit })] : []),
    t("autosave"),
    t(rules.releaseAtHandIn ? "resultsAtOnce" : "resultsLater"),
  ];
  return (
    <div className="space-y-2">
      <h2 className="text-base font-semibold">{t("title")}</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
