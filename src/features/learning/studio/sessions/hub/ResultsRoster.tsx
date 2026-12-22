"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LayoutGrid, List, Search } from "@/ui/icons/lucide";
import {
  PARTICIPATION as P,
  SESSION_FILTER_ALL as ALL,
  SESSION_PROCTORING as PROCTORING,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  hasHandedIn,
  paperToOpen,
  participantAttempt,
  participantReleasedAt,
  participationStatus,
  sessionMaximum,
  sessionParticipantProfile,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type { AssessmentSession } from "@/entities/instructor/sessions/assessmentSession.types";
import type { ReviewAttempt } from "@/entities/instructor/assessmentReview/assessmentReview.types";
import { ASSESSMENT_SOURCE_KINDS as SOURCE } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ParticipantViaBadge } from "../../participants/ParticipantViaBadge";
import { ParticipantContact } from "../../participants/ParticipantContact";
import { SessionParticipants } from "../../participants/SessionParticipants";
import { AttemptFlags } from "../../results/AttemptFlags";
import { ReleaseStateBadge } from "../../results/ReleaseStateBadge";
import { AttemptRecordSection } from "../../grading/AttemptRecordSection";
import { isFinishedLate } from "@/entities/learning/assessment/lateness.utils";
import { RemindRoundButton } from "./RemindRoundButton";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";

const VIEWS = { GRID: "grid", LIST: "list" } as const;
const CARD_FIELDS = { TIMING: "timing", PROCTORING: "proctoring", COMMENT: "comment" } as const;
type CardField = (typeof CARD_FIELDS)[keyof typeof CARD_FIELDS];
const MS_PER_MINUTE = 60_000;
// Score bands for the card colour, as a share of the paper's maximum.
const SCORE_BANDS = { GOOD: 0.8, FAIR: 0.5 } as const;

const STATUS_BADGES: Record<string, "neutral" | "info" | "success" | "warning" | "error"> = {
  [P.NOT_STARTED]: "neutral",
  [P.IN_PROGRESS]: "info",
  [P.SUBMITTED]: "success",
  [P.PENDING]: "warning",
  [P.READY]: "success",
  [P.RELEASED]: "success",
  [P.CHANGED]: "warning",
  [P.RESTRICTED]: "error",
  [P.ABSENT]: "neutral",
  [P.EXPIRED]: "warning",
  [P.INVALIDATED]: "error",
};

const scoreTone = (score: number, maximum: number) =>
  maximum <= 0
    ? "text-fg"
    : score / maximum >= SCORE_BANDS.GOOD
      ? "text-success"
      : score / maximum >= SCORE_BANDS.FAIR
        ? "text-warning"
        : "text-danger";

/** Who has taken the session, as cards: the first thing an instructor checks after opening it. */
export function ResultsRoster({ session }: { session: AssessmentSession }) {
  const t = useTranslations("instructor.sessions"),
    tRecord = useTranslations("instructor.attemptRecord"),
    tHub = useTranslations("instructor.sessions.hub"),
    locale = useLocale() as Locale,
    preview = useInstructorPreview();
  const [view, setView] = useState<string>(VIEWS.GRID),
    [search, setSearch] = useState(""),
    [cohort, setCohort] = useState(ALL),
    [needsReview, setNeedsReview] = useState(false),
    [fields, setFields] = useState<CardField[]>([CARD_FIELDS.TIMING, CARD_FIELDS.COMMENT]),
    [pickerOpen, setPickerOpen] = useState(false);
  const maximum = sessionMaximum(preview.model, session);
  // A class round's paper opens on its own page; course rounds keep the older attempt review.
  const reviewHref = (attempt: ReviewAttempt) =>
    session.source.kind === SOURCE.STANDALONE
      ? STUDIO_ROUTES.studioSessionPaper(session.id, attempt.id)
      : STUDIO_ROUTES.studioAttemptReview(attempt.id);
  const rows = session.participants.flatMap((p) => {
    const learner = sessionParticipantProfile(preview.model, session, p);
    if (!learner) return [];
    const status = participationStatus(preview.model, session, p);
    const done = hasHandedIn(preview.model, session, p);
    // After a retake the card keeps showing the paper that counts, not the unfinished one.
    const result = done ? paperToOpen(preview.model, session, p) : null;
    return [
      {
        participant: p,
        learner,
        status,
        done,
        attempt: result?.attempt ?? participantAttempt(preview.model, session, p),
        result,
        releasedAt: participantReleasedAt(preview.model, session, {
          ...p,
          attemptId: result?.attempt.id ?? p.attemptId,
        }),
      },
    ];
  });
  const submitted = rows.filter((r) => r.done).length;
  const visible = rows
    .filter(
      (r) =>
        (cohort === ALL || r.learner.cohortId === cohort) &&
        (!needsReview || (r.attempt != null && attemptIntegrity(r.attempt).needsReview)) &&
        `${r.learner.name} ${r.learner.email}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
    )
    // Submitted first, so the cards worth opening are on top.
    .sort((a, b) => Number(b.done) - Number(a.done) || a.learner.name.localeCompare(b.learner.name));
  const flagged = rows.filter((r) => r.attempt && attemptIntegrity(r.attempt).needsReview).length;
  const cohorts = preview.model.teachingCohorts.filter((c) => rows.some((r) => r.learner.cohortId === c.id));
  return (
    <section className="min-w-0 space-y-4">
      <header className="flex min-w-0 flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{tHub("rosterTitle")}</h2>
          <p className="mt-1 text-sm text-fg-muted">
            {tHub("rosterCount", { submitted, total: rows.length })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RemindRoundButton session={session} />
          <ToggleButtonGroup
            label={tHub("view")}
            type="single"
            size="sm"
            value={view}
            onChange={(value) => {
              if (typeof value === "string") setView(value);
            }}
          >
            <ToggleButton
              value={VIEWS.GRID}
              label={tHub("grid")}
              icon={<Icon icon={LayoutGrid} size="sm" />}
              isIconOnly
            />
            <ToggleButton
              value={VIEWS.LIST}
              label={tHub("list")}
              icon={<Icon icon={List} size="sm" />}
              isIconOnly
            />
          </ToggleButtonGroup>
        </div>
      </header>

      {view === VIEWS.LIST ? (
        <SessionParticipants session={session} />
      ) : (
        <>
          <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-end">
            <TextInput
              label={t("search")}
              isLabelHidden
              placeholder={tHub("searchPlaceholder")}
              startIcon={Search}
              value={search}
              onChange={setSearch}
            />
            <Selector
              label={t("group")}
              isLabelHidden
              value={cohort}
              onChange={setCohort}
              options={[
                { value: ALL, label: t("anyGroup") },
                ...cohorts.map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <Button
              variant="secondary"
              label={tHub("cardFields")}
              onClick={() => setPickerOpen((open) => !open)}
            />
          </div>

          <CheckboxInput
            size="sm"
            label={tRecord("filter", { count: flagged })}
            value={needsReview}
            onChange={setNeedsReview}
          />

          {pickerOpen ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-card border border-border bg-info-subtle px-4 py-3">
              <p className="text-sm font-medium">{tHub("cardFieldsTitle")}</p>
              {Object.values(CARD_FIELDS).map((field) => (
                <CheckboxInput
                  key={field}
                  size="sm"
                  label={tHub(`fields.${field}`)}
                  value={fields.includes(field)}
                  onChange={(on) => setFields(on ? [...fields, field] : fields.filter((f) => f !== field))}
                />
              ))}
              <Button size="sm" variant="primary" label={tHub("done")} onClick={() => setPickerOpen(false)} />
            </div>
          ) : null}

          {visible.length ? (
            <ul className="grid min-w-0 items-start gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {visible.map(({ participant, learner, status, done, attempt, result, releasedAt }) => {
                const minutes =
                  attempt?.startedAt && attempt.submittedAt
                    ? Math.max(
                        1,
                        Math.round(
                          (Date.parse(attempt.submittedAt) - Date.parse(attempt.startedAt)) / MS_PER_MINUTE,
                        ),
                      )
                    : null;
                return (
                  <li
                    key={learner.id}
                    className={`min-w-0 rounded-card border p-4 transition-colors duration-fast ${
                      done
                        ? "border-border bg-surface hover:border-border-strong"
                        : "border-transparent bg-surface-sunken"
                    }`}
                  >
                    {/* The status wraps below rather than cutting the name short on a phone. */}
                    <div className="flex min-w-0 flex-wrap items-start gap-3">
                      <Avatar name={learner.name} size="md" />
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="flex min-w-0 items-center gap-2 font-semibold">
                          <span className="break-words">{learner.name}</span>
                          <ParticipantViaBadge via={learner.via} />
                        </p>
                        <p className="truncate text-xs text-fg-muted">
                          {participant.via ? (
                            <ParticipantContact participant={participant} attempt={attempt} />
                          ) : (
                            (cohorts.find((c) => c.id === learner.cohortId)?.name ?? "")
                          )}
                        </p>
                      </div>
                      <Badge
                        variant={STATUS_BADGES[status] ?? "neutral"}
                        label={t(`participation.${status}`)}
                      />
                    </div>
                    {done ? (
                      <div className="mt-4 space-y-3">
                        <AttemptFlags attempt={attempt} />
                        <p className="flex flex-wrap items-center gap-1.5 empty:hidden">
                          {isFinishedLate(attempt?.submittedAt, session.settings.dueAt) ? (
                            <Badge variant="warning" label={tHub("late")} />
                          ) : null}
                          {/* The status badge above already says a paper is not released yet. */}
                          {result && releasedAt ? <ReleaseStateBadge releasedAt={releasedAt} /> : null}
                        </p>
                        {result && !result.pending ? (
                          <p className="flex items-baseline gap-2">
                            <span className={`text-2xl font-semibold ${scoreTone(result.score, maximum)}`}>
                              {result.score}
                            </span>
                            <span className="text-sm text-fg-muted">/ {maximum}</span>
                          </p>
                        ) : status === P.PENDING ? null : (
                          <p className="text-sm text-fg-muted">{t("pending")}</p>
                        )}
                        {fields.includes(CARD_FIELDS.TIMING) ? (
                          <dl className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <dt className="text-fg-muted">{tHub("duration")}</dt>
                              <dd className="font-medium">
                                {minutes === null ? "—" : tHub("minutes", { count: minutes })}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-fg-muted">{tHub("submittedAt")}</dt>
                              <dd className="font-medium">
                                {attempt?.submittedAt ? formatDateTime(attempt.submittedAt, locale) : "—"}
                              </dd>
                            </div>
                          </dl>
                        ) : null}
                        {fields.includes(CARD_FIELDS.PROCTORING) ? (
                          <p className="text-xs text-fg-muted">
                            {session.settings.delivery.proctoring === PROCTORING.OFF
                              ? tHub("proctoringOff")
                              : tHub("screenExits", { count: 0 })}
                          </p>
                        ) : null}
                        {fields.includes(CARD_FIELDS.COMMENT) ? (
                          <p className="text-xs text-fg-muted">{tHub("noComment")}</p>
                        ) : null}
                        {attempt && attemptIntegrity(attempt).needsReview ? (
                          <details className="min-w-0 text-sm">
                            <summary className="cursor-pointer font-medium">{tRecord("title")}</summary>
                            <div className="mt-2">
                              <AttemptRecordSection attempt={attempt} isTitleHidden />
                            </div>
                          </details>
                        ) : null}
                        {attempt ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            label={tHub("openAttempt")}
                            href={reviewHref(attempt)}
                          />
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title={rows.length ? t("empty") : tHub("emptyTitle")}
              description={tHub("emptyDescription")}
            />
          )}
        </>
      )}
    </section>
  );
}
