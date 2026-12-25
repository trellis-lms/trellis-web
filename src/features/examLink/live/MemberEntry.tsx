"use client";
import { useTranslations } from "next-intl";
import { ATTEMPT_STATES } from "@/entities/examAttempts/examAttempts.constants";
import { useStartLinkAttempt } from "@/entities/examLinks/examLinks.queries";
import type { ExamLink } from "@/entities/examLinks/examLinks.types";
import { useRouter } from "@/i18n/navigation";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { exitFullScreen } from "@/shared/lib/fullScreen";
import { withReturnTo } from "@/shared/navigation/returnTo";
import { LinkAttempts } from "./LinkAttempts";

/** A signed-in person: the paper goes under their account and then lives among their assignments. */
export function MemberEntry({ code, link, name }: { code: string; link: ExamLink; name: string }) {
  const t = useTranslations("examLink"),
    router = useRouter(),
    start = useStartLinkAttempt(),
    key = useAttemptKey(`${code}:start`, "start");
  const { assignment, roundId } = link;
  function onStart() {
    start.mutate(
      { code, key: key.current() },
      {
        onSuccess: (view) => {
          key.settle(true);
          router.push(
            view.state === ATTEMPT_STATES.HANDED_IN
              ? LEARNING_ROUTES.assignmentReceipt(view.roundId, view.id)
              : LEARNING_ROUTES.assignmentTake(view.roundId, view.id),
          );
        },
        onError: (cause) => {
          key.settle(!isOutcomeUnknown(cause));
          exitFullScreen();
        },
      },
    );
  }
  return (
    <LinkAttempts
      link={link}
      isStarting={start.isPending}
      error={start.error}
      onStart={onStart}
      onResume={() => {
        if (roundId && assignment?.runningAttemptId)
          router.push(LEARNING_ROUTES.assignmentTake(roundId, assignment.runningAttemptId));
      }}
      resultHref={(id) => withReturnTo(LEARNING_ROUTES.result(id), EXAM_LINK_ROUTES.exam(code))}
    >
      {assignment || !name ? null : <p className="text-sm text-fg-muted">{t("signedInNote", { name })}</p>}
    </LinkAttempts>
  );
}
