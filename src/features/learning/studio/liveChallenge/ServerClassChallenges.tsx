"use client";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { WIRE_PHASES } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { useClassChallenges } from "@/entities/liveChallenge/liveChallenge.queries";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ClassChallenges } from "./ClassChallenges";

// Most visits to a class only read, so the form loads when it is opened.
const ServerCreateChallenge = dynamic(
  () => import("./ServerCreateChallenge").then((module) => module.ServerCreateChallenge),
  { loading: () => null },
);
const LIST_HEIGHT = 120;

/** The live challenges of one class, read from the server. */
export function ServerClassChallenges({ classId, isReadOnly }: { classId: string; isReadOnly: boolean }) {
  const t = useTranslations("liveChallenge"),
    tRoot = useTranslations();
  const challenges = useClassChallenges(classId);
  useAllPages(challenges);
  if (challenges.isPending)
    return (
      <div role="status" aria-label={t("classTitle")}>
        <Skeleton height={LIST_HEIGHT} />
      </div>
    );
  if (challenges.isError)
    return (
      <ErrorState
        title={t("errors.loadFailed")}
        description={getApiErrorMessage(challenges.error, tRoot)}
        retryLabel={tRoot("common.actions.retry")}
        onRetry={() => void challenges.refetch()}
      />
    );
  return (
    <ClassChallenges
      rooms={challenges.data.pages
        .flatMap((page) => page.items)
        .map(({ id, examTitle, createdAt, playerCount, phase }) => ({
          id,
          examTitle,
          createdAt,
          playerCount,
          phase: WIRE_PHASES[phase],
        }))}
      isReadOnly={isReadOnly}
      renderForm={(onClose) => <ServerCreateChallenge classId={classId} onClose={onClose} />}
    />
  );
}
