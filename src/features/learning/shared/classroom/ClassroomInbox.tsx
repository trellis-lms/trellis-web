"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack } from "@astryxdesign/core/Stack";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { ClassroomView } from "@/entities/learning/classroom/classroom.selectors";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_QUESTION_STATES as Q,
  CLASSROOM_LIMITS as L,
} from "@/entities/learning/classroom/classroom.constants";
import { useClassroomAction } from "./useClassroomAction";
export function ClassroomInbox({
  view,
  area,
  refresh,
  onPage,
}: {
  view: ClassroomView;
  area: ContentArea;
  refresh: () => void;
  onPage: (page: number) => void;
}) {
  const t = useTranslations("classroom"),
    action = useClassroomAction(area, refresh),
    [text, setText] = useState(""),
    [anonymous, setAnonymous] = useState(false),
    teacher = view.role === "teacher";
  return (
    <section className="space-y-4 border-t border-border pt-5">
      <h2 className="text-xl font-semibold">{t("inbox")}</h2>
      <p className="text-sm text-fg-muted">{t("inboxNote")}</p>
      {!teacher && view.active ? (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await action.run({
              kind: A.QUESTION,
              sessionId: view.id,
              expectedRevision: view.revision,
              text,
              anonymous,
            });
            if (r?.ok) setText("");
          }}
        >
          <TextArea label={t("ask")} value={text} onChange={setText} maxLength={L.TEXT} />
          <CheckboxInput label={t("anonymous")} value={anonymous} onChange={setAnonymous} />
          <Button type="submit" label={t("sendQuestion")} isDisabled={action.busy} />
        </form>
      ) : null}
      <ul className="divide-y divide-border">
        {view.questions.map((q) => (
          <li key={q.id} className="space-y-2 py-3">
            <p className="text-xs text-fg-muted">
              {q.senderName ?? t("anonymousName")} · {t(`questionStates.${q.state}`)}
            </p>
            <p className="break-words whitespace-pre-wrap">{q.text}</p>
            <p className="text-sm">{t("votes", { count: q.votes })}</p>
            <HStack gap={2} wrap="wrap">
              {teacher ? (
                Object.values(Q)
                  .filter((state) => state !== q.state)
                  .map((state) => (
                    <Button
                      key={state}
                      size="sm"
                      variant="secondary"
                      label={t(`moderate.${state}`)}
                      isDisabled={action.busy || !view.active}
                      onClick={() => {
                        void action.run({
                          kind: A.MODERATE,
                          sessionId: view.id,
                          expectedRevision: view.revision,
                          questionId: q.id,
                          state,
                        });
                      }}
                    />
                  ))
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  label={t(q.voted ? "voted" : "vote")}
                  isDisabled={action.busy || !view.active || q.own || q.voted || q.state === Q.HIDDEN}
                  onClick={() => {
                    void action.run({
                      kind: A.VOTE,
                      sessionId: view.id,
                      expectedRevision: view.revision,
                      questionId: q.id,
                    });
                  }}
                />
              )}
            </HStack>
          </li>
        ))}
      </ul>
      <HStack gap={2} wrap="wrap">
        <Button
          label={t("previous")}
          variant="ghost"
          isDisabled={view.questionPage <= 0}
          onClick={() => onPage(view.questionPage - 1)}
        />
        <p className="text-sm">{t("page", { number: view.questionPage + 1, total: view.questionPages })}</p>
        <Button
          label={t("next")}
          variant="ghost"
          isDisabled={view.questionPage + 1 >= view.questionPages}
          onClick={() => onPage(view.questionPage + 1)}
        />
      </HStack>
      {action.error ? (
        <p role="alert" className="text-danger">
          {t(`errors.${action.error}`)}
        </p>
      ) : null}
    </section>
  );
}
