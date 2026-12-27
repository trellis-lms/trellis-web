"use client";
import { useMemo, type ReactNode } from "react";
import { AttemptTakerProvider } from "@/entities/examAttempts/attemptTaker.context";
import { guestAttemptsOf, guestPictureLinksOf } from "@/entities/examLinks/examLinks.api";
import { examLinkKeys } from "@/entities/examLinks/examLinks.queries";
import { MediaLinksProvider } from "@/entities/media/media.queries";

/** The attempt screens below work on this browser's guest of the link, not on a signed-in student. */
export function GuestAttempts({
  code,
  attemptId,
  children,
}: {
  code: string;
  attemptId: string;
  children: ReactNode;
}) {
  const taker = useMemo(
    () => ({ client: guestAttemptsOf(code), listsKey: examLinkKeys.guest(code), isGuest: true }),
    [code],
  );
  const pictures = useMemo(() => guestPictureLinksOf(code, attemptId), [code, attemptId]);
  return (
    <AttemptTakerProvider value={taker}>
      <MediaLinksProvider value={pictures}>{children}</MediaLinksProvider>
    </AttemptTakerProvider>
  );
}
