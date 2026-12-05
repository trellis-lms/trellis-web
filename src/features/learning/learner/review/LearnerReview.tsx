"use client";
import { PersonalRecallLibrary } from "../../shared/personalPrep/PersonalRecallLibrary";
import { useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { IconTile } from "@/ui/primitives/IconTile";
import { RotateCcw } from "@/ui/icons/lucide";
import {
  LEARNER_IDENTITIES,
  LEARNER_ACTION_DELAY,
  LEARNER_ERRORS,
} from "@/entities/learning/preview/learnerPreview.constants";
import { SAVED_KINDS } from "@/entities/learning/library/library.types";
import { RECALL_RATINGS } from "@/entities/learning/library/flashcard.constants";
import { recallDueAt } from "@/entities/learning/library/flashcard.preview";
import type { RecallCommand, RecallRating } from "@/entities/learning/library/flashcard.types";
import type { PracticeEntry } from "@/entities/learning/library/practiceLibrary.types";
import type { LearnerError } from "@/entities/learning/preview/learnerPreview.types";
import { learnerCanReadSource } from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { RecallHistory } from "./RecallHistory";
type Session = { id: string; entries: PracticeEntry[]; index: number; revealed: boolean };
export function LearnerReview() {
  const t = useTranslations("learnerReview"),
    locale = useLocale(),
    preview = useLearnerPreview();
  const instance = useId(),
    serial = useRef(0),
    busy = useRef(false);
  const [session, setSession] = useState<Session | null>(null),
    [pending, setPending] = useState(false),
    [attempt, setAttempt] = useState<RecallCommand | null>(null),
    [error, setError] = useState<LearnerError | null>(null),
    [exit, setExit] = useState(false);
  const owned = preview.model.library.filter(
    (item) =>
      !item.personal &&
      item.ownerId === LEARNER_IDENTITIES[preview.persona].id &&
      item.kind !== SAVED_KINDS.LESSON,
  );
  const due = owned.filter((item) => item.dueAt <= preview.getNow());
  const current = session?.entries[session.index];
  const live =
    current &&
    preview.model.library.find(
      (item) =>
        item.id === current.id && !item.personal && item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
    );
  const source = live && preview.model.sources.find((item) => item.id === live.sourceId);
  const readable = source && learnerCanReadSource(preview.model, preview.persona, preview.access, source);
  const done = Boolean(session && session.index >= session.entries.length);
  function start() {
    serial.current += 1;
    setSession({
      id: `${instance}:${serial.current}`,
      entries: due.map((item) => ({ ...item })),
      index: 0,
      revealed: false,
    });
    setAttempt(null);
    setError(null);
  }
  async function rate(rating: RecallRating) {
    if (busy.current || !session?.revealed || !current || !live) return;
    const command = attempt ?? {
      itemId: current.id,
      clientReviewId: `${session.id}:${current.id}`,
      rating,
      expectedRevision: current.revision,
    };
    busy.current = true;
    setPending(true);
    setAttempt(command);
    setError(null);
    const generation = preview.generation;
    await new Promise((resolve) => setTimeout(resolve, LEARNER_ACTION_DELAY));
    const result = preview.runReview(command, generation);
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
    <div className="flex min-w-0 flex-col gap-5">
      <PersonalRecallLibrary />
      <header className="flex items-start gap-3 rounded-card border border-border bg-info-subtle p-5">
        <IconTile icon={RotateCcw} className="bg-surface" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fg-muted">{t("description")}</p>
        </div>
      </header>
      {!session ? (
        <section className="rounded-card border border-border bg-surface p-5">
          {!owned.length ? (
            <EmptyState title={t("emptyLibrary")} description={t("emptyLibraryNote")} />
          ) : !due.length ? (
            <EmptyState title={t("noDue")} description={t("noDueNote")} />
          ) : (
            <>
              <h2 className="text-lg font-semibold">{t("dueCount", { count: due.length })}</h2>
              <p className="mt-2 text-sm text-fg-muted">{t("startNote")}</p>
              <Button className="mt-4" size="sm" variant="primary" label={t("start")} onClick={start} />
            </>
          )}
          <Button className="mt-4" variant="ghost" size="sm" label={t("library")} href={R.library} />
        </section>
      ) : done ? (
        <section className="rounded-card border border-border bg-success-subtle p-5">
          <h2 className="text-xl font-semibold">{t("complete")}</h2>
          <p className="mt-2 text-sm">{t("summary", { count: session.index, remaining: due.length })}</p>
          <p className="mt-3 text-xs leading-relaxed text-fg-muted">{t("officialNote")}</p>
          <Button className="mt-4" variant="secondary" size="sm" label={t("library")} href={R.library} />
        </section>
      ) : !current || !live ? (
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
      ) : (
        <section className="rounded-card border border-border bg-surface p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-fg-muted">
              {t("position", { current: session.index + 1, total: session.entries.length })}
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
            value={(session.index / session.entries.length) * 100}
            isLabelHidden
          />
          <div className="my-5 rounded-card bg-canvas px-4 py-8 text-center">
            <p className="text-xs font-medium text-fg-brand">{t(session.revealed ? "answer" : "prompt")}</p>
            <h2 className="mt-4 text-3xl leading-relaxed font-semibold break-words">{current.term}</h2>
            {session.revealed ? (
              <>
                <p className="mt-4 text-lg">{current.meaning}</p>
                {readable ? (
                  <p className="mt-3 text-sm leading-relaxed text-fg-muted">{current.example}</p>
                ) : (
                  <p className="mt-3 text-xs text-fg-muted">{t("sourceUnavailable")}</p>
                )}
              </>
            ) : (
              <p className="mt-4 text-sm text-fg-muted">{t("thinkFirst")}</p>
            )}
          </div>
          {!session.revealed ? (
            <Button
              className="w-full"
              variant="primary"
              size="sm"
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
                      {t("nextDue", {
                        date: formatDateTime(recallDueAt(rating, preview.getNow()), locale),
                      })}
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
                {t(`errors.${error}`)}
              </p>
              {error === LEARNER_ERRORS.CONFLICT ? (
                <Button className="mt-3" variant="secondary" size="sm" label={t("reload")} onClick={start} />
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
          <p className="mt-5 text-xs leading-relaxed text-fg-muted">{t("officialNote")}</p>
        </section>
      )}
      <RecallHistory />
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
