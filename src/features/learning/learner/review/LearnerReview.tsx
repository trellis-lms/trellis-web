"use client";
import { useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { IconTile } from "@/ui/primitives/IconTile";
import { Bookmark, CalendarClock, CircleCheck, Layers, RotateCcw } from "@/ui/icons/lucide";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { RECALL_RATINGS } from "@/entities/learning/library/flashcard.constants";
import { recallDueAt } from "@/entities/learning/library/flashcard.preview";
import type { RecallRating } from "@/entities/learning/library/flashcard.types";
import {
  reviewCards,
  videoLessonErrorKey,
  type ReviewCard,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { WordReviewCommand } from "@/entities/instructor/videoLessons/videoLessons.types";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { ExamGames } from "./ExamGames";
import { ExamsToRevisit } from "./ExamsToRevisit";
import { RecallHistory } from "./RecallHistory";
import { SavedVideoWords } from "./SavedVideoWords";

const DUE_PREVIEW = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const WELL_KNOWN: ReadonlySet<string> = new Set([RECALL_RATINGS.GOOD, RECALL_RATINGS.EASY]);
type Session = { id: string; cards: ReviewCard[]; index: number; revealed: boolean };
const cardKey = (card: ReviewCard) => `${card.lesson.id}:${card.word.id}`;

/**
 * The student's review: the words they saved in video lessons come back as cards on a spaced
 * schedule, next to the released papers worth rereading. Cards live in the store the teacher shares.
 */
export function LearnerReview() {
  const t = useTranslations("learnerReview"),
    locale = useLocale() as Locale,
    preview = useOptionalInstructorPreview();
  const instance = useId(),
    serial = useRef(0),
    busy = useRef(false);
  const [session, setSession] = useState<Session | null>(null),
    [pending, setPending] = useState(false),
    [attempt, setAttempt] = useState<WordReviewCommand | null>(null),
    [error, setError] = useState<InstructorError | null>(null),
    [exit, setExit] = useState(false);

  const learnerId = preview?.learnerIdentity.id ?? "";
  const now = preview?.classNow ?? "";
  const cards = preview ? reviewCards(preview.model, learnerId) : [];
  const due = cards.filter((card) => card.dueAt <= now);
  const logs = preview ? preview.model.wordReviewLog.filter((item) => item.learnerId === learnerId) : [];
  const weekAgo = now ? new Date(Date.parse(now) - WEEK_MS).toISOString() : "";
  const stats = [
    { key: "due", icon: RotateCcw, tone: "bg-info-subtle", value: due.length },
    { key: "words", icon: Bookmark, tone: "bg-canvas", value: cards.length },
    {
      key: "known",
      icon: CircleCheck,
      tone: "bg-success-subtle",
      value: cards.filter((card) => card.lastRating && WELL_KNOWN.has(card.lastRating)).length,
    },
    {
      key: "week",
      icon: CalendarClock,
      tone: "bg-warning-subtle",
      value: logs.filter((item) => item.reviewedAt >= weekAgo).length,
    },
  ] as const;

  const current = session?.cards[session.index];
  const done = Boolean(session && session.index >= session.cards.length);

  function start() {
    serial.current += 1;
    setSession({ id: `${instance}:${serial.current}`, cards: due, index: 0, revealed: false });
    setAttempt(null);
    setError(null);
  }
  async function rate(rating: RecallRating) {
    if (!preview || busy.current || !session?.revealed || !current) return;
    const command = attempt ?? {
      lessonId: current.lesson.id,
      wordId: current.word.id,
      clientReviewId: `${session.id}:${cardKey(current)}`,
      rating,
      expectedRevision: current.revision,
    };
    busy.current = true;
    setPending(true);
    setAttempt(command);
    setError(null);
    await new Promise((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.reviewWord(command);
    busy.current = false;
    setPending(false);
    if (result.ok) {
      setSession((previous) =>
        previous ? { ...previous, index: previous.index + 1, revealed: false } : null,
      );
      setAttempt(null);
    } else setError(result.error);
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="max-w-2xl min-w-0">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>

      {!preview ? (
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      ) : (
        <>
          <section aria-label={t("statsLabel")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ key, icon, tone, value }) => (
              <div
                key={key}
                className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-4"
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${tone}`}>
                  <Icon icon={icon} size="md" color="primary" />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl leading-none font-semibold">{value}</span>
                  <span className="mt-1 block text-xs text-fg-muted">{t(`stats.${key}`)}</span>
                </span>
              </div>
            ))}
          </section>

          <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="flex min-w-0 flex-col gap-6">
              {!session ? (
                <section className="rounded-card border border-border bg-surface p-5">
                  {!cards.length ? (
                    <EmptyState title={t("emptyLibrary")} description={t("emptyLibraryNote")} />
                  ) : !due.length ? (
                    <EmptyState
                      title={t("noDue")}
                      description={t("noDueNote", {
                        date: formatDateTime(cards[0]?.dueAt ?? now, locale),
                      })}
                    />
                  ) : (
                    <div className="flex min-w-0 flex-col gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <IconTile icon={Layers} className="bg-info-subtle" />
                        <div className="min-w-0">
                          <h2 className="text-lg font-semibold">{t("dueCount", { count: due.length })}</h2>
                          <p className="mt-1 text-sm text-fg-muted">{t("startNote")}</p>
                        </div>
                      </div>
                      <ul aria-label={t("dueTerms")} className="flex min-w-0 flex-wrap gap-2">
                        {due.slice(0, DUE_PREVIEW).map((card) => (
                          <li
                            key={cardKey(card)}
                            className="max-w-full truncate rounded-control border border-border bg-canvas px-3 py-1.5 text-sm font-medium"
                          >
                            {card.word.word}
                          </li>
                        ))}
                        {due.length > DUE_PREVIEW ? (
                          <li className="px-1 py-1.5 text-sm text-fg-muted">
                            {t("moreDue", { count: due.length - DUE_PREVIEW })}
                          </li>
                        ) : null}
                      </ul>
                      <span className="self-start">
                        <Button variant="primary" label={t("start")} onClick={start} />
                      </span>
                    </div>
                  )}
                </section>
              ) : done ? (
                <section className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-success-subtle p-5">
                  <h2 className="text-xl font-semibold">{t("complete")}</h2>
                  <p className="text-sm">{t("summary", { count: session.index, remaining: due.length })}</p>
                  <span className="self-start">
                    <Button
                      variant="secondary"
                      label={t("backToOverview")}
                      onClick={() => setSession(null)}
                    />
                  </span>
                </section>
              ) : !current ? (
                <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
              ) : (
                <section className="rounded-card border border-border bg-surface p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs font-medium text-fg-muted">
                      {t("position", { current: session.index + 1, total: session.cards.length })}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      label={t("exit")}
                      isDisabled={pending}
                      onClick={() => setExit(true)}
                    />
                  </div>
                  <ProgressBar
                    className="mt-3"
                    label={t("progress")}
                    value={(session.index / session.cards.length) * 100}
                    isLabelHidden
                  />
                  <div className="my-5 rounded-card bg-canvas px-4 py-8 text-center">
                    <p className="text-xs font-medium text-fg-brand">
                      {t(session.revealed ? "answer" : "prompt")}
                    </p>
                    <h2 className="mt-4 text-3xl leading-relaxed font-semibold break-words">
                      {current.word.word}
                    </h2>
                    {session.revealed ? (
                      <>
                        <p className="mt-4 text-lg">{current.word.meaning}</p>
                        {current.word.sentence ? (
                          <p className="mt-3 text-sm leading-relaxed text-fg-muted">
                            {current.word.sentence}
                          </p>
                        ) : null}
                        <p className="mt-3 text-xs text-fg-muted">{current.lesson.title}</p>
                      </>
                    ) : (
                      <p className="mt-4 text-sm text-fg-muted">{t("thinkFirst")}</p>
                    )}
                  </div>
                  {!session.revealed ? (
                    <Button
                      className="w-full"
                      variant="primary"
                      label={t("reveal")}
                      onClick={() => setSession({ ...session, revealed: true })}
                    />
                  ) : (
                    <>
                      <h3 className="mb-3 text-sm font-medium">{t("chooseRating")}</h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Object.values(RECALL_RATINGS).map((rating) => (
                          <div key={rating} className="rounded-control border border-border bg-canvas p-3">
                            <Button
                              className="w-full"
                              variant={rating === RECALL_RATINGS.GOOD ? "primary" : "secondary"}
                              size="sm"
                              label={t(`ratings.${rating}`)}
                              isDisabled={pending || attempt !== null}
                              onClick={() => {
                                void rate(rating);
                              }}
                            />
                            <p className="mt-2 text-xs leading-relaxed text-fg-muted">
                              {t("nextDue", { date: formatDateTime(recallDueAt(rating, now), locale) })}
                            </p>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {pending ? (
                    <p role="status" className="mt-4 text-sm text-fg-muted">
                      {t("saving")}
                    </p>
                  ) : null}
                  {error ? (
                    <div className="mt-4 rounded-control bg-warning-subtle p-4">
                      <p role="alert" className="text-sm">
                        {t(`errors.${videoLessonErrorKey(error)}`)}
                      </p>
                      {error === INSTRUCTOR_ERRORS.CONFLICT ? (
                        <Button
                          className="mt-3"
                          variant="secondary"
                          size="sm"
                          label={t("reload")}
                          onClick={start}
                        />
                      ) : attempt ? (
                        <Button
                          className="mt-3"
                          variant="secondary"
                          size="sm"
                          label={t("retry")}
                          isLoading={pending}
                          onClick={() => {
                            void rate(attempt.rating);
                          }}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </section>
              )}
              <SavedVideoWords cards={cards} now={now} />
              <ExamsToRevisit />
            </div>
            <RecallHistory logs={logs} now={now} />
          </div>
          <ExamGames />
        </>
      )}

      <Dialog isOpen={exit} onOpenChange={setExit} purpose="form">
        <DialogHeader title={t("exitTitle")} />
        <div className="p-5">
          <p className="text-sm leading-relaxed text-fg-muted">{t("exitNote")}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="secondary" label={t("stay")} onClick={() => setExit(false)} />
            <Button
              size="sm"
              variant="primary"
              label={t("confirmExit")}
              onClick={() => {
                setSession(null);
                setAttempt(null);
                setError(null);
                setExit(false);
              }}
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
