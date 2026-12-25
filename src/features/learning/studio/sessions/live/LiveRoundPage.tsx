"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { ROUND_AUDIENCES, ROUND_STATES } from "@/entities/examRounds/examRounds.constants";
import { useOpenRound, useRound } from "@/entities/examRounds/examRounds.queries";
import type { RoundView } from "@/entities/examRounds/examRounds.types";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ArrowLeft, Share2 } from "@/ui/icons/lucide";
import { LiveRoundOverview } from "./LiveRoundOverview";
import { LiveRoundSettings } from "./LiveRoundSettings";
import { ROUND_COMMANDS, RoundCommandDialog, type RoundCommand } from "./RoundCommandDialog";
import { RoundStateBadge } from "./RoundStateBadge";
import { useRoundErrorText } from "./useRoundErrorText";

// Its QR code library is worth loading only when the teacher shares.
const Share = dynamic(() => import("./LiveRoundShare").then((module) => module.LiveRoundShare));

/** One round: where it stands, what may be done with it, its students and its settings. */
export function LiveRoundPage({ roundId, isSettings }: { roundId: string; isSettings: boolean }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const round = useRound(roundId);
  const back = (
    <span className="self-start">
      <Button
        size="sm"
        variant="ghost"
        icon={<Icon icon={ArrowLeft} size="sm" />}
        label={t("common.back")}
        href={STUDIO_ROUTES.studioSessions}
      />
    </span>
  );

  if (round.isPending)
    return (
      <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-4">
        <Skeleton height={120} />
        <Skeleton height={240} />
      </div>
    );
  // A later refetch that fails keeps the screen and the form on it.
  if (!round.data) {
    const isMissing = ApiError.is(round.error) && round.error.status === HTTP_STATUS.NOT_FOUND;
    return (
      <div className="space-y-4">
        {back}
        {isMissing ? (
          <EmptyState title={t("round.unavailable")} description={t("round.unavailableNote")} />
        ) : (
          <ErrorState
            title={t("common.loadFailed")}
            description={errorText(round.error)}
            retryLabel={t("common.retry")}
            onRetry={() => void round.refetch()}
          />
        )}
      </div>
    );
  }
  const data = round.data;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <TrailName name={data.settings.name} />
      <RoundHeader round={data} />
      <TabList value={isSettings ? "settings" : "overview"} onChange={() => undefined} hasDivider>
        <Tab value="overview" label={t("round.overview")} href={STUDIO_ROUTES.studioSession(data.id)} />
        <Tab
          value="settings"
          label={t("round.settings")}
          href={STUDIO_ROUTES.studioSession(data.id, "settings")}
        />
      </TabList>
      {isSettings ? <LiveRoundSettings key={data.id} round={data} /> : <LiveRoundOverview round={data} />}
    </div>
  );
}

function RoundHeader({ round }: { round: RoundView }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const [command, setCommand] = useState<RoundCommand | null>(null),
    [isSharing, setIsSharing] = useState(false);
  const open = useOpenRound();
  const { state } = round;
  const isUnopened = state === ROUND_STATES.DRAFT || state === ROUND_STATES.SCHEDULED;

  return (
    <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0 space-y-2">
        <RoundStateBadge state={state} />
        <h1 className="text-2xl font-semibold break-words">{round.settings.name}</h1>
        <p className="text-sm break-words text-fg-muted">
          {t("round.exam", { title: round.exam.title, revision: round.exam.revision ?? 1 })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 md:justify-end">
        {isUnopened ? (
          <Button
            variant="primary"
            label={t("actions.open")}
            isLoading={open.isPending}
            onClick={() =>
              open.mutate(
                { id: round.id, version: round.version ?? 0 },
                {
                  onSuccess: () => toast({ body: t("actions.opened") }),
                  onError: (error) => toast({ body: errorText(error), tone: TOAST_TONES.ERROR }),
                },
              )
            }
          />
        ) : null}
        {state === ROUND_STATES.OPEN ? (
          <Button
            variant="primary"
            label={t("actions.close")}
            onClick={() => setCommand(ROUND_COMMANDS.CLOSE)}
          />
        ) : null}
        {isUnopened || state === ROUND_STATES.OPEN ? (
          <Button
            variant="secondary"
            icon={<Icon icon={Share2} size="sm" />}
            label={t("actions.share")}
            onClick={() => setIsSharing(true)}
          />
        ) : null}
        {isUnopened || state === ROUND_STATES.OPEN ? (
          <Button
            variant="secondary"
            label={t("actions.cancel")}
            onClick={() => setCommand(ROUND_COMMANDS.CANCEL)}
          />
        ) : null}
        {isUnopened || state === ROUND_STATES.CANCELLED ? null : (
          <Button
            variant="secondary"
            label={t("round.gradebook")}
            href={STUDIO_ROUTES.studioGradebookOfRound(round.id)}
          />
        )}
        {state === ROUND_STATES.CLOSED ? (
          <Button
            variant="secondary"
            label={t("actions.archive")}
            onClick={() => setCommand(ROUND_COMMANDS.ARCHIVE)}
          />
        ) : null}
      </div>
      {isSharing ? (
        <Share
          roundId={round.id}
          isLinkOnly={
            round.settings.audience === ROUND_AUDIENCES.LINK &&
            (round.state === ROUND_STATES.SCHEDULED || round.state === ROUND_STATES.OPEN)
          }
          onClose={() => setIsSharing(false)}
        />
      ) : null}
      {command ? (
        <RoundCommandDialog round={round} command={command} onClose={() => setCommand(null)} />
      ) : null}
    </header>
  );
}
