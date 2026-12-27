"use client";

import { useTranslations } from "next-intl";
import { ExamDevicePanel } from "./ExamDevicePanel";

/** The device section of a timed round's page. */
export function RoundDevices({ roundId }: { roundId: string }) {
  const t = useTranslations("examRounds.devices");
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <ExamDevicePanel roundId={roundId} />
    </section>
  );
}
