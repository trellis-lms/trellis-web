"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { MEDIA_QUERIES } from "@/shared/constants/media.constants";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { useIsVideoStudyOffered } from "../hooks/useIsVideoStudyOffered";

const TITLE_ID = "home-phone-modes-title";

/** Holds the rail's height until the cards are there, so nothing below them moves. */
const PLACEHOLDER = <li aria-hidden className="min-h-88 w-75 shrink-0 rounded-dialog bg-surface" />;

// Only a phone shows the cards, and they are below the first screenful: no other visitor loads them.
const ModeCards = dynamic(
  () => import("../components/modeCards/ModeCards").then((module) => module.ModeCards),
  { ssr: false, loading: () => PLACEHOLDER },
);

/** One sentence, four ways to learn it: a rail the visitor swipes; nothing in it moves by itself. */
export function PhoneModes() {
  const t = useTranslations("home.phone.modes");
  const isPhone = useMediaQuery(MEDIA_QUERIES.PHONE);
  const isOffered = useIsVideoStudyOffered();
  if (!isOffered) return null;
  return (
    <section aria-labelledby={TITLE_ID} className="bg-canvas py-12">
      <h2 id={TITLE_ID} className="px-5 text-3xl leading-tight font-bold tracking-tight text-balance text-fg">
        {t("title")}
      </h2>
      {/* Focusable so a keyboard can scroll it. */}
      <ul
        aria-label={t("label")}
        tabIndex={0}
        className="mt-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-2 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {isPhone ? <ModeCards /> : PLACEHOLDER}
      </ul>
    </section>
  );
}
