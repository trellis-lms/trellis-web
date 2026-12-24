import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { isRoundsMocked } from "@/mocks/domains";
import { LiveAttemptReceipt } from "@/features/learning/learner/assignments/live/attempt/LiveAttemptReceipt";

export const generateMetadata = createLocalizedMetadata("examRounds.attempt.receiptTitle");

export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale; roundId: string; attemptId: string }>;
}) {
  const { locale, roundId, attemptId } = await params;
  setRequestLocale(locale);
  // The sample runtime returns to the round's page after a hand-in; only the server keeps receipts.
  if (isRoundsMocked()) notFound();
  return (
    <LiveAttemptReceipt roundId={decodeURIComponent(roundId)} attemptId={decodeURIComponent(attemptId)} />
  );
}
