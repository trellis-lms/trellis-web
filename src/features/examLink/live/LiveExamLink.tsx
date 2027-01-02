"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useMe } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import {
  EXAM_LINK_ERROR_MESSAGES,
  EXAM_LINK_STATES,
  EXAM_LINK_VIEWERS,
  isGuestsOff,
} from "@/entities/examLinks/examLinks.constants";
import { useExamLink, useGuestExamLink } from "@/entities/examLinks/examLinks.queries";
import type { ExamLink, ExamLinkState } from "@/entities/examLinks/examLinks.types";
import { EXAM_LINK_AVAILABILITY as AVAILABILITY } from "@/entities/learning/assessment/examLink.constants";
import type { ExamLinkAvailability } from "@/entities/learning/assessment/examLink.types";
import { AreaClosed } from "@/features/shell/AreaClosed";
import { usePathname } from "@/i18n/navigation";
import { isMissingResource } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { ErrorState } from "@/ui/feedback/ErrorState";
import {
  AvailabilityNote,
  ExamLinkNotFound,
  LinkLayout,
  type LinkedRound,
  OwnerPreviewBanner,
  RoundFacts,
} from "../pages/LinkSummary";
import { GuestEntry } from "./GuestEntry";
import { MemberEntry } from "./MemberEntry";

const AVAILABILITY_OF = {
  [EXAM_LINK_STATES.NOT_YET]: AVAILABILITY.NOT_YET,
  [EXAM_LINK_STATES.OPEN]: AVAILABILITY.OPEN,
  [EXAM_LINK_STATES.CLOSED]: AVAILABILITY.CLOSED,
} as const satisfies Record<ExamLinkState, ExamLinkAvailability>;

/**
 * What is behind a link, for a signed-in person or for a guest of this browser. A guest's running
 * paper comes first even when someone has signed in since: its clock is still going.
 */
export function LiveExamLink({ code }: { code: string }) {
  const { signedIn, hydrated } = useSession();
  const me = useMe();
  const isExamsOpen = useIsAreaOpen(AREA_SWITCHES.EXAMS);
  const guest = useGuestExamLink(code),
    member = useExamLink(code, { enabled: hydrated && signedIn });
  // Only the first answer about the guest is waited for: reading it again must not take the page,
  // and a start on its way, off the screen.
  if (!hydrated || !guest.isFetched) return <Loading />;

  const isGuest = !signedIn || Boolean(guest.data?.assignment?.runningAttemptId);
  const link = isGuest ? guest : member;
  if (link.data)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {link.data.viewer === EXAM_LINK_VIEWERS.OWNER && link.data.roundId ? (
          <OwnerPreviewBanner roundId={link.data.roundId} />
        ) : null}
        <LinkLayout
          round={roundOf(link.data)}
          summary={<Summary link={link.data} />}
          panel={
            isGuest && guest.data ? (
              <GuestEntry code={code} link={guest.data} />
            ) : link.data.viewer === EXAM_LINK_VIEWERS.OWNER ? null : (
              <MemberEntry code={code} link={link.data} name={me.data?.displayName ?? ""} />
            )
          }
        />
      </div>
    );
  if (link.isPending) return <Loading />;
  if (isGuest && isGuestsOff(link.error))
    return isExamsOpen ? <SignInOnly /> : <AreaClosed area={AREA_SWITCHES.EXAMS} />;
  if (isMissingResource(link.error)) return <ExamLinkNotFound />;
  return <LoadFailure error={link.error} onRetry={() => void link.refetch()} />;
}

function roundOf(link: ExamLink): LinkedRound {
  return {
    name: link.title,
    teacherName: link.teacherName,
    availability: AVAILABILITY_OF[link.state],
    opensAt: link.opensAt,
    closesAt: link.closesAt,
    durationMinutes: link.durationMinutes,
    maxAttempts: link.maxAttempts,
    questionCount: link.questionCount ?? 0,
  };
}

function Summary({ link }: { link: ExamLink }) {
  const round = roundOf(link);
  return (
    <>
      <RoundFacts round={round} />
      <AvailabilityNote round={round} seated={Boolean(link.assignment?.attemptsUsed)} />
    </>
  );
}

function Loading() {
  const t = useTranslations("examRounds.common");
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-6">
      <Skeleton height={240} />
      <Skeleton height={200} />
    </div>
  );
}

function LoadFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTranslations("examLink"),
    tRoot = useTranslations();
  return (
    <ErrorState
      title={t("loadFailed")}
      description={getApiErrorMessage(error, tRoot, { codeMessages: EXAM_LINK_ERROR_MESSAGES })}
      retryLabel={t("retry")}
      onRetry={onRetry}
    />
  );
}

function SignInOnly() {
  const t = useTranslations("examLink"),
    pathname = usePathname();
  return (
    <EmptyState
      title={t("signInOnlyTitle")}
      description={t("signInOnlyNote")}
      actions={
        <Button
          variant="primary"
          label={t("signInButton")}
          href={`${AUTH_ROUTES.login}?${new URLSearchParams({ [REDIRECT_PARAM]: pathname })}`}
        />
      }
    />
  );
}
