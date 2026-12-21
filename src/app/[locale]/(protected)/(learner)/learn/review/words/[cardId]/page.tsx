import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { createLocalizedMetadata } from "@/i18n/metadata";
import type { Locale } from "@/i18n/routing";
import { CardDetailPage } from "@/features/learning/learner/review/words/CardDetailPage";

export const generateMetadata = createLocalizedMetadata("learnerReview.card.metaTitle");

export default async function Page({ params }: { params: Promise<{ locale: Locale; cardId: string }> }) {
  const values = await params;
  setRequestLocale(values.locale);
  // Card ids carry ":" separators, which this runtime leaves encoded in route params.
  let cardId: string;
  try {
    cardId = decodeURIComponent(values.cardId);
  } catch {
    notFound();
  }
  return <CardDetailPage cardId={cardId} />;
}
