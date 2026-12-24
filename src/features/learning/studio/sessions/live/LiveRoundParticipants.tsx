"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  PAPER_BADGES,
  PAPER_STATUS,
  PARTICIPANT_BADGES,
  PARTICIPANT_STATUS,
  ROUND_STATES,
} from "@/entities/examRounds/examRounds.constants";
import { useRoundParticipants } from "@/entities/examRounds/examRounds.queries";
import type { RoundParticipant, RoundView } from "@/entities/examRounds/examRounds.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { LiveRoundReminder } from "./LiveRoundReminder";
import { PARTICIPANT_ACTIONS, ParticipantDialog, type ParticipantAction } from "./ParticipantDialog";
import { useRoundErrorText } from "./useRoundErrorText";

/** Who the round reaches, what each has done, and the changes a teacher may make for one student. */
export function LiveRoundParticipants({ round }: { round: RoundView }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const participants = useRoundParticipants(round.id);
  const [chosen, setChosen] = useState<{ action: ParticipantAction; student: RoundParticipant } | null>(null);
  const items = participants.data?.items ?? [];
  const isChangeable = round.state !== ROUND_STATES.CANCELLED && round.state !== ROUND_STATES.ARCHIVED;

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="round-students">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="round-students" className="text-lg font-semibold">
          {t("participants.title")}
        </h2>
        <LiveRoundReminder round={round} participants={items} />
      </div>
      {participants.isPending ? (
        <Skeleton height={160} />
      ) : participants.isError ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={errorText(participants.error)}
          retryLabel={t("common.retry")}
          onRetry={() => void participants.refetch()}
        />
      ) : items.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
          {items.map((student) => (
            <Row
              key={student.studentId}
              student={student}
              round={round}
              isChangeable={isChangeable}
              onAction={(action) => setChosen({ action, student })}
            />
          ))}
        </ul>
      ) : (
        <EmptyState title={t("participants.empty")} description={t("participants.emptyNote")} />
      )}
      {chosen ? (
        <ParticipantDialog
          roundId={round.id}
          action={chosen.action}
          student={chosen.student}
          onClose={() => setChosen(null)}
        />
      ) : null}
    </section>
  );
}

function Row({
  student,
  round,
  isChangeable,
  onAction,
}: {
  student: RoundParticipant;
  round: RoundView;
  isChangeable: boolean;
  onAction: (action: ParticipantAction) => void;
}) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const name = student.name || t("common.someone");
  const classes = round.classes.filter((entry) => student.classIds.includes(entry.id)).map((c) => c.name);
  const isRestricted = student.status === PARTICIPANT_STATUS.RESTRICTED;
  return (
    <li className="flex min-w-0 items-center gap-3 px-4 py-3">
      <Avatar name={name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium break-words">{name}</span>
        <span className="block text-xs break-words text-fg-muted">
          {[
            student.alias ? t("participants.alias", { alias: student.alias }) : "",
            formatList(classes, locale),
            student.handedInAt
              ? t("participants.handedInAt", { date: formatDateTime(student.handedInAt, locale) })
              : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className="mt-1 flex flex-wrap gap-1.5">
          <Badge
            variant={PARTICIPANT_BADGES[student.status]}
            label={t(`participants.status.${student.status}`)}
          />
          {student.paperStatus ? (
            <Badge
              variant={PAPER_BADGES[student.paperStatus]}
              label={t(`participants.paper.${student.paperStatus}`)}
            />
          ) : null}
          {student.late ? <Badge variant="warning" label={t("student.lateBadge")} /> : null}
          {student.reachable ? null : <Badge variant="neutral" label={t("participants.gone")} />}
        </span>
      </span>
      {typeof student.score === "number" && typeof student.maxScore === "number" ? (
        <span className="shrink-0 text-right">
          <PaperScore score={student.score} maximum={student.maxScore} className="text-sm" />
          {student.paperStatus === PAPER_STATUS.TO_MARK ? (
            <span className="block text-xs text-fg-muted">{t("participants.soFar")}</span>
          ) : null}
        </span>
      ) : null}
      {isChangeable && student.reachable ? (
        <MoreMenu
          label={t("participants.menu", { name })}
          items={[
            isRestricted
              ? {
                  label: t("participants.restore"),
                  onClick: () => onAction(PARTICIPANT_ACTIONS.RESTORE),
                }
              : {
                  label: t("participants.restrict"),
                  onClick: () => onAction(PARTICIPANT_ACTIONS.RESTRICT),
                },
            { label: t("participants.setAlias"), onClick: () => onAction(PARTICIPANT_ACTIONS.ALIAS) },
          ]}
        />
      ) : null}
    </li>
  );
}
