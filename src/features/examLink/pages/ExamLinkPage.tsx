"use client";
import dynamic from "next/dynamic";
import { useSyncExternalStore, type ComponentProps } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { isRoundsMocked } from "@/mocks/domains";
import { CONTAINER_WIDTHS, Container } from "@/ui/layout/Container";
import { EXAM_LINK_SCREENS, type ExamLinkScreen } from "./examLink.constants";

// Each mode loads only its own screens: the sample store and the server screens share almost no code.
const Sample = dynamic(() => import("./ExamLinkSample").then((module) => module.ExamLinkSample));
const Live = dynamic(() => import("../live/LiveExamLink").then((module) => module.LiveExamLink));
const LiveTake = dynamic(() => import("../live/LiveExamLinkTake").then((module) => module.LiveExamLinkTake));

const noopSubscribe = () => () => {};

/**
 * The public page of a round: anyone with the link takes the exam here. Who is looking (a signed-in
 * person, a guest of this browser) is known only in the browser, so the page waits for it.
 */
export function ExamLinkPage({
  code,
  screen = EXAM_LINK_SCREENS.SUMMARY,
  componentMessages,
}: {
  code: string;
  screen?: ExamLinkScreen;
  componentMessages: ComponentProps<typeof InternationalizationProvider>["messages"];
}) {
  const locale = useLocale();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const isTaking = screen === EXAM_LINK_SCREENS.TAKE;
  const content = !hydrated ? (
    <Skeleton className="h-48 w-full rounded-card" />
  ) : isRoundsMocked() ? (
    <Sample code={code} screen={screen} />
  ) : isTaking ? (
    <LiveTake code={code} />
  ) : (
    <Live code={code} />
  );
  return (
    <InternationalizationProvider locale={locale} messages={componentMessages}>
      {isTaking ? (
        content
      ) : (
        <Container width={CONTAINER_WIDTHS.NARROW} className="py-8">
          {content}
        </Container>
      )}
    </InternationalizationProvider>
  );
}
