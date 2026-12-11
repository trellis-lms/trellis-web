"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import {
  PRONUNCIATION_MODES as M,
  PRONUNCIATION_STATES as S,
  PRONUNCIATION_ACTIONS as A,
  PRONUNCIATION_FOCUS,
} from "@/entities/learning/pronunciation/pronunciation.constants";
import { PRONUNCIATION_PROMPTS } from "@/entities/learning/pronunciation/pronunciation.fixtures";
import type {
  PronunciationPrompt,
  PronunciationFocus,
  PronunciationMode,
} from "@/entities/learning/pronunciation/pronunciation.types";
import { LEARNER_IDENTITIES, LEARNER_ERRORS } from "@/entities/learning/preview/learnerPreview.constants";
import { learnerCanReadSource } from "@/entities/learning/preview/learnerPreview.selectors";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
import { LearnerDataChoices } from "../personal/LearnerDataChoices";
type CaptureState = (typeof S)[keyof typeof S];
export function LearnerPronunciation({
  requestedPrompt,
  attemptId,
}: {
  requestedPrompt?: string;
  attemptId?: string;
}) {
  const t = useTranslations("learnerVoice"),
    preview = useLearnerPreview();
  const prompts = PRONUNCIATION_PROMPTS.filter((item) => {
    const source = preview.model.sources.find((source) => source.id === item.sourceId);
    return source && learnerCanReadSource(preview.model, preview.persona, preview.access, source);
  });
  const requestedAttempt = attemptId
    ? preview.model.pronunciationAttempts.find(
        (item) => item.id === attemptId && item.ownerId === LEARNER_IDENTITIES[preview.persona].id,
      )
    : undefined;
  const initial = requestedAttempt
    ? prompts.find((item) => item.id === requestedAttempt.promptId)
    : requestedPrompt
      ? prompts.find((item) => item.id === requestedPrompt)
      : prompts[0];
  const [selected, setSelected] = useState(initial?.id ?? "");
  const prompt = prompts.find((item) => item.id === selected);
  if (!initial || !prompt || (attemptId && !requestedAttempt))
    return (
      <section className="space-y-4">
        <EmptyState title={t("unavailable")} description={t("unavailableNote")} />
        <Button label={t("lessons")} href={R.courses} />
      </section>
    );
  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t("note")}</p>
      </header>
      <Selector
        label={t("prompt")}
        value={selected}
        isDisabled={Boolean(attemptId)}
        onChange={setSelected}
        options={prompts.map((item) => ({ value: item.id, label: item.text }))}
      />
      <PronunciationWorkspace
        key={`${prompt.id}:${attemptId ?? ""}`}
        prompt={prompt}
        initialAttemptId={requestedAttempt?.id}
      />
    </section>
  );
}
function PronunciationWorkspace({
  prompt,
  initialAttemptId,
}: {
  prompt: PronunciationPrompt;
  initialAttemptId?: string;
}) {
  const t = useTranslations("learnerVoice"),
    locale = useLocale(),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const [state, setState] = useState<CaptureState>(S.READY),
    [deviceError, setDeviceError] = useState<PronunciationMode | null>(null),
    [focus, setFocus] = useState<PronunciationFocus>(PRONUNCIATION_FOCUS[0]),
    [previousId, setPreviousId] = useState<string | null>(null),
    [selectedAttempt, setSelectedAttempt] = useState<string | null>(initialAttemptId ?? null),
    [removeId, setRemoveId] = useState<string | null>(null),
    [discard, setDiscard] = useState(false);
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const consent = preview.model.preferences[ownerId]?.voice ?? false;
  const attempts = preview.model.pronunciationAttempts.filter(
    (item) => item.ownerId === ownerId && item.promptId === prompt.id,
  );
  const result = attempts.find((item) => item.id === selectedAttempt);
  const attempt = useAttemptKey(`${prompt.id}:${previousId}:${focus}`);
  function start() {
    setDeviceError(null);
    if (preview.pronunciationMode === M.DENIED || preview.pronunciationMode === M.NO_DEVICE) {
      setDeviceError(preview.pronunciationMode);
      return;
    }
    setState(S.RECORDING);
  }
  function stop() {
    if (preview.pronunciationMode === M.NO_AUDIO || preview.pronunciationMode === M.INVALID) {
      setDeviceError(preview.pronunciationMode);
      setState(S.READY);
      return;
    }
    setState(S.PREVIEW);
  }
  async function submit() {
    setState(S.PROCESSING);
    const outcome = await action.run({
      kind: A.SUBMIT,
      requestId: attempt.current(),
      promptId: prompt.id,
      mode: preview.pronunciationMode,
      focus,
      previousId,
    });
    if (!outcome) return;
    if (outcome.ok && outcome.id) {
      setSelectedAttempt(outcome.id);
      setState(S.FEEDBACK);
      attempt.settle(true);
    } else {
      setState(S.PREVIEW);
      if (outcome && !outcome.ok && outcome.error !== LEARNER_ERRORS.FAILURE) attempt.settle(true);
    }
  }
  function retry(id: string, target: PronunciationFocus) {
    setPreviousId(id);
    setFocus(target);
    setState(S.READY);
    setDeviceError(null);
    action.clearError();
  }
  return (
    <section className="min-w-0 space-y-6">
      <section className="space-y-3 rounded-card border border-border bg-info-subtle p-5">
        <h2 className="text-sm font-medium text-fg-brand">{t("readAloud")}</h2>
        <p lang="zh" className="text-2xl leading-relaxed">
          {focus === PRONUNCIATION_FOCUS[1] ? prompt.focus : prompt.text}
        </p>
        <p className="text-sm text-fg-muted">{prompt.reference}</p>
        <p className="text-xs leading-relaxed text-fg-muted">{t("referenceNote")}</p>
        <Button label={t("source")} size="sm" href={R.lesson(prompt.courseSlug, prompt.lessonId)} />
      </section>
      <LearnerDataChoices voiceOnly />
      {!consent ? (
        <p className="rounded-control bg-warning-subtle p-4 text-sm">{t("consentRequired")}</p>
      ) : (
        <section className="space-y-4 border-y border-border py-5">
          <h2 className="text-lg font-semibold">{t(`capture.${state}`)}</h2>
          <p className="text-sm leading-relaxed text-fg-muted">{t("simulation")}</p>
          {state === S.READY ? <Button label={t("start")} variant="primary" onClick={start} /> : null}
          {state === S.RECORDING ? (
            <>
              <p role="status" className="text-sm text-fg-brand">
                {t("recordingNote")}
              </p>
              <Button label={t("stop")} variant="primary" onClick={stop} />
            </>
          ) : null}
          {state === S.PREVIEW ? (
            <>
              <p className="text-sm">{t("previewNote")}</p>
              <p className="rounded-control bg-surface-sunken p-4 text-base" lang="zh">
                {focus === PRONUNCIATION_FOCUS[1] ? prompt.focus : prompt.text}
              </p>
              <Button
                label={t("submit")}
                variant="primary"
                onClick={() => {
                  void submit();
                }}
              />
            </>
          ) : null}
          {state === S.PROCESSING ? (
            <section className="space-y-3">
              <p role="status" className="text-sm text-fg-brand">
                {t("processingNote")}
              </p>
              <Button
                label={t("cancelProcessing")}
                onClick={() => {
                  action.cancel();
                  setState(S.PREVIEW);
                }}
              />
            </section>
          ) : null}
          {state === S.RECORDING || state === S.PREVIEW ? (
            <Button className="ml-2" label={t("discard")} onClick={() => setDiscard(true)} />
          ) : null}
          {deviceError ? (
            <section role="alert" className="space-y-2 rounded-control bg-warning-subtle p-4">
              <p className="text-sm">{t(`modes.${deviceError}`)}</p>
              <p className="text-xs text-fg-muted">{t(`recovery.${deviceError}`)}</p>
            </section>
          ) : null}
          <LearnerActionNotice error={action.error} />
        </section>
      )}
      {result ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">{t("feedback")}</h2>
          <p className="text-xs text-fg-muted">
            {t("attemptDate", { date: formatDateTime(result.at, locale) })}
          </p>
          <p className="text-sm font-medium">{t(`modes.${result.mode}`)}</p>
          {result.mode === M.AVAILABLE ? (
            <>
              <p className="text-sm leading-relaxed">{t("feedbackNote")}</p>
              <ul className="list-inside list-disc space-y-2 text-sm text-fg-muted">
                <li>{t("feedbackPacing")}</li>
                <li>{t("feedbackFocus", { phrase: prompt.focus })}</li>
              </ul>
              <section className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  label={t("retryPhrase")}
                  onClick={() => retry(result.id, PRONUNCIATION_FOCUS[1])}
                />
                <Button
                  size="sm"
                  label={t("retryWhole")}
                  onClick={() => retry(result.id, PRONUNCIATION_FOCUS[0])}
                />
              </section>
            </>
          ) : (
            <>
              <p className="text-sm text-fg-muted">{t(`recovery.${result.mode}`)}</p>
              <Button label={t("retryWhole")} onClick={() => retry(result.id, PRONUNCIATION_FOCUS[0])} />
            </>
          )}
          <p className="rounded-control bg-warning-subtle p-3 text-xs leading-relaxed">{t("officialNote")}</p>
        </section>
      ) : null}
      <section>
        <h2 className="text-lg font-semibold">{t("history")}</h2>
        <p className="mt-2 text-xs text-fg-muted">{t("comparison")}</p>
        {!attempts.length ? (
          <p className="mt-3 text-sm text-fg-muted">{t("empty")}</p>
        ) : (
          <ol className="mt-3 divide-y divide-border">
            {[...attempts].reverse().map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <section className="min-w-0">
                  <p className="text-sm">{t("attemptNumber", { count: attempts.length - index })}</p>
                  <p className="text-xs text-fg-muted">{formatDateTime(item.at, locale)}</p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {t(`focus.${item.focus}`)} · {t(`modes.${item.mode}`)}
                  </p>
                  {item.previousId ? <p className="mt-1 text-xs text-fg-muted">{t("retryOf")}</p> : null}
                </section>
                <section className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    label={t("view")}
                    isDisabled={action.pending}
                    href={R.pronunciationAttempt(item.id)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    label={t("remove")}
                    isDisabled={action.pending}
                    onClick={() => {
                      action.clearError();
                      setRemoveId(item.id);
                    }}
                  />
                </section>
              </li>
            ))}
          </ol>
        )}
      </section>
      <Dialog
        isOpen={discard || Boolean(removeId)}
        onOpenChange={(open) => {
          if (!open && !action.pending) {
            setDiscard(false);
            setRemoveId(null);
          }
        }}
        purpose="form"
      >
        <DialogHeader title={t(discard ? "discardTitle" : "removeTitle")} />
        <p className="my-4 text-sm text-fg-muted">{t(discard ? "discardNote" : "removeNote")}</p>
        <LearnerActionNotice error={action.error} />
        <section className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="destructive"
            label={t("confirm")}
            isLoading={action.pending}
            onClick={() => {
              if (discard) {
                setState(S.READY);
                setDiscard(false);
                attempt.settle(true);
              } else if (removeId)
                void action.run({ kind: A.REMOVE, id: removeId }).then((outcome) => {
                  if (outcome?.ok) {
                    if (selectedAttempt === removeId) {
                      setSelectedAttempt(null);
                      setState(S.READY);
                    }
                    if (previousId === removeId) setPreviousId(null);
                    setRemoveId(null);
                  }
                });
            }}
          />
          <Button
            label={t("cancel")}
            isDisabled={action.pending}
            onClick={() => {
              setDiscard(false);
              setRemoveId(null);
            }}
          />
        </section>
      </Dialog>
      <Button label={t("privacy")} variant="ghost" size="sm" href={R.privacy} />
    </section>
  );
}
