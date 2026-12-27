"use client";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  PAPER_BADGES,
  PAPER_STATUS,
  PARTICIPANT_BADGES,
  PARTICIPANT_ENTRIES,
  PARTICIPANT_STATUS,
  ROUND_AUDIENCES,
  ROUND_STATES,
} from "@/entities/examRounds/examRounds.constants";
import { useRoundParticipantCounts, useRoundParticipants } from "@/entities/examRounds/examRounds.queries";
import type { RoundParticipant, RoundView } from "@/entities/examRounds/examRounds.types";
import { seatKeyOf } from "@/entities/examRounds/examRounds.utils";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { formatDateTime, formatList } from "@/shared/lib/format";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { LiveReminderHistory, LiveRoundReminder } from "./LiveRoundReminder";
import { PARTICIPANT_ACTIONS, ParticipantDialog, type ParticipantAction } from "./ParticipantDialog";
import { ParticipantFilterBar } from "./ParticipantFilterBar";
import { RemoveGuestDetailsDialog } from "./RemoveGuestDetailsDialog";
import { RoundReleaseDialog } from "./RoundReleaseDialog";
import { useParticipantFilters } from "./useParticipantFilters";
import { useRoundErrorText } from "./useRoundErrorText";
import { useSeatName } from "./useSeatName";

/** Who the round reaches, what each has done, and the changes a teacher may make for one student. */
export function LiveRoundParticipants({ round }: { round: RoundView }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const { filters, write, clear } = useParticipantFilters();
  // Typing changes the address at once; the request follows when the keys pause.
  const search = useDebouncedValue(filters.q)?.trim();
  const { classId, entry, status, paper } = filters;
  const params = {
    ...(search ? { q: search } : {}),
    ...(classId ? { classId } : {}),
    ...(entry ? { entry } : {}),
    ...(status ? { status } : {}),
    ...(paper ? { paperStatus: [paper] } : {}),
  };
  const participants = useRoundParticipants(round.id, params),
    counts = useRoundParticipantCounts(round.id);
  const { items, ...pager } = useCursorPages(participants, params);
  const [chosen, setChosen] = useState<{ action: ParticipantAction; student: RoundParticipant } | null>(null);
  const [forgotten, setForgotten] = useState<{ guestId: string; name: string } | null>(null);
  const [isReleasing, setIsReleasing] = useState(false);
  const { total = 0, remindable = 0, releasable = 0 } = counts.data ?? {};
  const isFiltered = Object.values(filters).some(Boolean);
  const isChangeable = round.state !== ROUND_STATES.CANCELLED && round.state !== ROUND_STATES.ARCHIVED;

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="round-students">
      <div id={TOUR_TARGETS.GRADE} className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="round-students" className="text-lg font-semibold">
          {t("participants.title")}
          {total ? (
            <span className="ml-2 text-sm font-normal text-fg-muted tabular-nums">{total}</span>
          ) : null}
        </h2>
        <div className="flex flex-wrap gap-2">
          <LiveRoundReminder round={round} remindable={remindable} />
          {releasable ? (
            <Button
              variant="primary"
              size="sm"
              label={t("results.releaseCount", { count: releasable })}
              onClick={() => setIsReleasing(true)}
            />
          ) : null}
        </div>
      </div>
      <LiveReminderHistory round={round} />
      {isFiltered || items?.length ? (
        <ParticipantFilterBar
          classes={round.classes}
          isLinkOnly={round.settings.audience === ROUND_AUDIENCES.LINK}
          filters={filters}
          write={write}
          clear={clear}
        />
      ) : null}
      {items?.length ? (
        <div aria-busy={participants.isFetching} className="space-y-3">
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {items.map((student) => (
              <Row
                key={seatKeyOf(student)}
                student={student}
                round={round}
                isChangeable={isChangeable}
                onAction={(action) => setChosen({ action, student })}
                onForget={setForgotten}
              />
            ))}
          </ul>
          <CursorPager pager={pager} />
        </div>
      ) : participants.isError ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={errorText(participants.error)}
          retryLabel={t("common.retry")}
          onRetry={() => void participants.refetch()}
        />
      ) : !items ? (
        <Skeleton height={160} />
      ) : isFiltered ? (
        <EmptyState
          title={t("participants.noMatch")}
          description={t("participants.noMatchNote")}
          actions={<Button variant="secondary" label={t("participants.filters.clear")} onClick={clear} />}
        />
      ) : (
        <EmptyState
          title={t("participants.empty")}
          description={t(
            round.settings.audience === ROUND_AUDIENCES.LINK
              ? "participants.emptyLinkNote"
              : "participants.emptyNote",
          )}
        />
      )}
      {isReleasing ? <RoundReleaseDialog roundId={round.id} onClose={() => setIsReleasing(false)} /> : null}
      {chosen ? (
        <ParticipantDialog
          roundId={round.id}
          action={chosen.action}
          student={chosen.student}
          onClose={() => setChosen(null)}
        />
      ) : null}
      {forgotten ? (
        <RemoveGuestDetailsDialog {...forgotten} roundId={round.id} onClose={() => setForgotten(null)} />
      ) : null}
    </section>
  );
}

function Row({
  student,
  round,
  isChangeable,
  onAction,
  onForget,
}: {
  student: RoundParticipant;
  round: RoundView;
  isChangeable: boolean;
  onAction: (action: ParticipantAction) => void;
  onForget: (guest: { guestId: string; name: string }) => void;
}) {
  const t = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const name = useSeatName()(student);
  const classes = round.classes.filter((entry) => student.classIds.includes(entry.id)).map((c) => c.name);
  const isRestricted = student.status === PARTICIPANT_STATUS.RESTRICTED;
  const { can } = useCan();
  // Only a timed paper that is still being written is tied to a device.
  const canMoveDevice =
    (can(PERMISSIONS.EXAM_ROUND_MANAGE) || can(PERMISSIONS.EXAM_ATTEMPT_RECOVER)) &&
    Boolean(round.settings.durationMinutes) &&
    Boolean(student.runningAttemptId) &&
    !isRestricted &&
    !student.voidedAt;
  const { guestId, detailsClearedAt } = student;
  const isActionable = isChangeable && !student.voidedAt;
  // A restricted seat can always be restored, even one the audience no longer holds.
  const actions =
    isActionable && (student.reachable || isRestricted)
      ? [
          isRestricted
            ? { label: t("participants.restore"), onClick: () => onAction(PARTICIPANT_ACTIONS.RESTORE) }
            : { label: t("participants.restrict"), onClick: () => onAction(PARTICIPANT_ACTIONS.RESTRICT) },
          // Cleared details stay cleared, so no name can be given back.
          ...(detailsClearedAt
            ? []
            : [{ label: t("participants.setAlias"), onClick: () => onAction(PARTICIPANT_ACTIONS.ALIAS) }]),
          ...(student.attemptId
            ? [
                {
                  label: t("participants.invalidate"),
                  onClick: () => onAction(PARTICIPANT_ACTIONS.INVALIDATE),
                },
              ]
            : []),
        ]
      : [];
  if (canMoveDevice)
    actions.unshift({
      label: t("participants.moveDevice"),
      onClick: () => onAction(PARTICIPANT_ACTIONS.MOVE_DEVICE),
    });
  // A request to be forgotten does not depend on the state of the round or of the paper.
  if (guestId && !detailsClearedAt)
    actions.push({ label: t("participants.removeDetails"), onClick: () => onForget({ guestId, name }) });
  return (
    <li className="flex min-w-0 flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
      <Avatar name={name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium break-words">{name}</span>
        <span className="block text-xs break-words text-fg-muted">
          {[
            student.alias ? t("participants.alias", { alias: student.alias }) : "",
            student.email ?? "",
            formatList(classes, locale),
            student.handedInAt
              ? t("participants.handedInAt", { date: formatDateTime(student.handedInAt, locale) })
              : student.startedAt
                ? t("participants.startedAt", { date: formatDateTime(student.startedAt, locale) })
                : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        <span className="mt-1 flex flex-wrap gap-1.5">
          {student.voidedAt ? (
            <Badge variant="error" label={t("participants.voided")} />
          ) : (
            <Badge
              variant={PARTICIPANT_BADGES[student.status]}
              label={t(`participants.status.${student.status}`)}
            />
          )}
          {student.paperStatus ? (
            <Badge
              variant={PAPER_BADGES[student.paperStatus]}
              label={t(`participants.paper.${student.paperStatus}`)}
            />
          ) : null}
          {student.entry === PARTICIPANT_ENTRIES.LINK ? (
            <Badge
              variant="info"
              label={t(student.guestId ? "participants.guest" : "participants.viaLink")}
            />
          ) : null}
          {student.late ? <Badge variant="warning" label={t("student.lateBadge")} /> : null}
          {student.reachable ? null : <Badge variant="neutral" label={t("participants.gone")} />}
        </span>
      </span>
      {student.openAttemptId || typeof student.score === "number" ? (
        // A phone keeps the name and the menu on the first line; score and paper go under them.
        <span className="order-last flex basis-full items-center justify-between gap-3 pl-9 sm:order-none sm:basis-auto sm:pl-0">
          {typeof student.score === "number" && typeof student.maxScore === "number" ? (
            <span className="min-w-0 sm:shrink-0 sm:text-right">
              <PaperScore score={student.score} maximum={student.maxScore} className="text-sm" />
              {student.paperStatus === PAPER_STATUS.TO_MARK ? (
                <span className="block text-xs text-fg-muted">{t("participants.soFar")}</span>
              ) : null}
            </span>
          ) : null}
          {student.openAttemptId ? (
            <span className="ml-auto shrink-0">
              <Button
                size="sm"
                variant={student.paperStatus === PAPER_STATUS.TO_MARK ? "secondary" : "ghost"}
                label={t(
                  student.paperStatus === PAPER_STATUS.TO_MARK
                    ? "participants.mark"
                    : "participants.openPaper",
                )}
                aria-label={t("participants.openPaperOf", { name })}
                href={STUDIO_ROUTES.studioPaper(student.openAttemptId)}
              />
            </span>
          ) : null}
        </span>
      ) : null}
      {actions.length ? <MoreMenu label={t("participants.menu", { name })} items={actions} /> : null}
    </li>
  );
}
