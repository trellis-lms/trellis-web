"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { LEARNER_IDENTITIES, LEARNER_ERRORS } from "@/entities/learning/preview/learnerPreview.constants";
import { recommendLessons } from "@/entities/learning/personalization/personalization.selectors";
import {
  TUTOR_PROMPTS as P,
  TUTOR_ACTIONS as A,
  TUTOR_QUESTION_LIMIT,
} from "@/entities/learning/tutor/tutor.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLearnerAction } from "../shared/useLearnerAction";
import { LearnerActionNotice } from "../shared/LearnerActionNotice";
import { TutorTranscript } from "./TutorTranscript";
import { TutorHistory } from "./TutorHistory";
export function LearnerTutor({
  requestedCourse,
  requestedLesson,
  conversationId,
}: {
  requestedCourse?: string;
  requestedLesson?: string;
  conversationId?: string;
}) {
  const t = useTranslations("learnerTutor"),
    preview = useLearnerPreview();
  const choices = recommendLessons(
    preview.model,
    preview.persona,
    preview.access,
    preview.personalizationMode,
  );
  const conversation = conversationId
    ? preview.model.tutorExchanges.find(
        (item) =>
          item.conversationId === conversationId &&
          item.ownerId === LEARNER_IDENTITIES[preview.persona].id &&
          item.retained &&
          preview.model.preferences[item.ownerId]?.tutorHistory,
      )
    : undefined;
  const initial = conversation
    ? choices.find(
        (item) => item.courseSlug === conversation.courseSlug && item.lessonId === conversation.lessonId,
      )
    : requestedCourse || requestedLesson
      ? choices.find((item) => item.courseSlug === requestedCourse && item.lessonId === requestedLesson)
      : choices[0];
  const [selected, setSelected] = useState(initial ? `${initial.courseSlug}:${initial.lessonId}` : "");
  const target = choices.find((item) => `${item.courseSlug}:${item.lessonId}` === selected);
  if (!initial || !target || (conversationId && !conversation))
    return (
      <section className="space-y-4">
        <EmptyState title={t("sourceUnavailable")} description={t("redacted")} />
        <Button label={t("chooseLesson")} href={R.courses} />
      </section>
    );
  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t("note")}</p>
      </header>
      <Selector
        label={t("lesson")}
        value={selected}
        isDisabled={Boolean(conversationId)}
        onChange={setSelected}
        options={choices.map((item) => ({ value: `${item.courseSlug}:${item.lessonId}`, label: item.title }))}
      />
      <TutorWorkspace key={selected} courseSlug={target.courseSlug} lessonId={target.lessonId} />
      <TutorHistory />
    </section>
  );
}
function TutorWorkspace({ courseSlug, lessonId }: { courseSlug: string; lessonId: string }) {
  const t = useTranslations("learnerTutor"),
    preview = useLearnerPreview(),
    action = useLearnerAction();
  const [question, setQuestion] = useState(""),
    [currentIds, setCurrentIds] = useState<string[]>([]),
    [clear, setClear] = useState(false);
  const ownerId = LEARNER_IDENTITIES[preview.persona].id;
  const history = preview.model.preferences[ownerId]?.tutorHistory ?? false;
  const exchanges = preview.model.tutorExchanges.filter(
    (item) =>
      item.ownerId === ownerId &&
      item.courseSlug === courseSlug &&
      item.lessonId === lessonId &&
      ((history && item.retained) || currentIds.includes(item.id)),
  );
  const attempt = useAttemptKey(`${courseSlug}:${lessonId}:${question}`);
  async function ask(prompt: (typeof P)[keyof typeof P]) {
    const result = await action.run({
      kind: A.ASK,
      requestId: attempt.current(),
      courseSlug,
      lessonId,
      prompt,
      question: prompt === P.CUSTOM ? question : "",
      mode: preview.tutorMode,
    });
    if (result?.ok && result.id) {
      const id = result.id;
      setCurrentIds((previous) => (previous.includes(id) ? previous : [...previous, id]));
      attempt.settle(true);
      setQuestion("");
    } else if (result && !result.ok && result.error !== LEARNER_ERRORS.FAILURE) attempt.settle(true);
  }
  return (
    <section className="min-w-0 space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-fg-muted">{t(history ? "historyOn" : "historyOff")}</p>
        <Button size="sm" variant="ghost" label={t("settings")} href={R.settings} />
      </section>
      <TutorTranscript exchanges={exchanges} />
      <form
        className="space-y-4 border-t border-border pt-5"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(P.CUSTOM);
        }}
      >
        <TextArea
          label={t("question")}
          value={question}
          isDisabled={action.pending}
          onChange={setQuestion}
          rows={3}
          htmlMaxLength={TUTOR_QUESTION_LIMIT}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (question.trim() && !action.pending) void ask(P.CUSTOM);
            }
          }}
        />
        <p className="text-xs text-fg-muted">{t("keyboard")}</p>
        <p className="text-xs text-fg-muted">{t("customNote")}</p>
        <section className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="primary"
            label={t("ask")}
            isLoading={action.pending}
            isDisabled={!question.trim()}
          />
          {[P.EXPLAIN, P.EXAMPLE, P.QUIZ].map((prompt) => (
            <Button
              key={prompt}
              label={t(`prompts.${prompt}`)}
              size="sm"
              isDisabled={action.pending}
              onClick={() => {
                void ask(prompt);
              }}
            />
          ))}
        </section>
        <LearnerActionNotice error={action.error} />
        {action.pending ? <Button label={t("cancelPending")} size="sm" onClick={action.cancel} /> : null}
      </form>
      <section className="flex flex-wrap gap-2">
        <Button size="sm" label={t("openLesson")} href={R.lesson(courseSlug, lessonId)} />
        <Button
          size="sm"
          variant="ghost"
          label={t("clear")}
          isDisabled={!exchanges.length || action.pending}
          onClick={() => setClear(true)}
        />
      </section>
      <Dialog
        isOpen={clear}
        onOpenChange={(open) => {
          if (!action.pending) setClear(open);
        }}
        purpose="form"
      >
        <DialogHeader title={t("clear")} />
        <p className="my-4 text-sm text-fg-muted">{t("clearNote")}</p>
        <LearnerActionNotice error={action.error} />
        <section className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="destructive"
            label={t("confirmClear")}
            isLoading={action.pending}
            onClick={() => {
              void action.run({ kind: A.CLEAR, courseSlug, lessonId }).then((result) => {
                if (result?.ok) {
                  setClear(false);
                  setCurrentIds([]);
                }
              });
            }}
          />
          <Button label={t("close")} isDisabled={action.pending} onClick={() => setClear(false)} />
        </section>
      </Dialog>
    </section>
  );
}
