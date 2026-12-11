"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/Stack";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { ClassroomView } from "@/entities/learning/classroom/classroom.selectors";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_ROUND_KINDS as K,
  CLASSROOM_UNDERSTANDING as U,
  CLASSROOM_LIMITS as L,
} from "@/entities/learning/classroom/classroom.constants";
import { useClassroom } from "./ClassroomContext";
import { useClassroomAction } from "./useClassroomAction";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
export function ClassroomRounds({
  view,
  area,
  refresh,
}: {
  view: ClassroomView;
  area: ContentArea;
  refresh: () => void;
}) {
  const api = useClassroom(),
    t = useTranslations("classroom"),
    action = useClassroomAction(area, refresh);
  const [kind, setKind] = useState<string>(K.UNDERSTANDING),
    [prompt, setPrompt] = useState(""),
    [question, setQuestion] = useState(""),
    [minutes, setMinutes] = useState<number>(L.ROUND_MINUTES);
  const teacher = view.role === "teacher",
    current = view.current;
  const runtime = api.runtime(area);
  const choices = teacher ? api.questions(view.classId ?? "") : [];
  return (
    <section className="space-y-4 border-t border-border pt-5">
      <h2 className="text-xl font-semibold">{t("checks")}</h2>
      <p className="text-sm text-fg-muted">{t("checkNote")}</p>
      {teacher && view.active && !current ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void action.run({
              kind: A.ROUND,
              sessionId: view.id,
              expectedRevision: view.revision,
              roundKind: kind === K.OBJECTIVE ? K.OBJECTIVE : K.UNDERSTANDING,
              prompt,
              questionRevisionId: question,
              minutes,
            });
          }}
        >
          <Selector
            label={t("roundKind")}
            value={kind}
            onChange={setKind}
            options={Object.values(K).map((value) => ({ value, label: t(`kinds.${value}`) }))}
          />
          <TextArea label={t("prompt")} value={prompt} onChange={setPrompt} maxLength={L.TEXT} />
          {kind === K.OBJECTIVE ? (
            <Selector
              label={t("question")}
              value={question}
              onChange={setQuestion}
              options={[
                { value: "", label: t("select") },
                ...choices.map((q) => ({
                  value: q.id,
                  label: t("questionVersion", { title: q.title, number: q.version }),
                })),
              ]}
            />
          ) : null}
          <NumberInput
            label={t("roundMinutes")}
            value={minutes}
            onChange={setMinutes}
            min={1}
            max={L.ROUND_MINUTES}
            isIntegerOnly
          />
          <Button type="submit" label={t("openRound")} isDisabled={action.busy} />
        </form>
      ) : null}
      {current ? (
        <section className="space-y-3 rounded-control bg-surface-sunken p-4">
          <h3 className="font-semibold">
            {t("round", { number: current.number })} · {t(`kinds.${current.kind}`)}
          </h3>
          <p className="whitespace-pre-wrap">{current.prompt}</p>
          {!current.active ? <p className="text-sm">{t("roundExpired")}</p> : null}
          {teacher ? (
            <Button
              label={t("closeRound")}
              isDisabled={action.busy || !view.active}
              onClick={() => {
                void action.run({ kind: A.END_ROUND, sessionId: view.id, expectedRevision: view.revision });
              }}
            />
          ) : current.kind === K.UNDERSTANDING ? (
            <HStack gap={2} wrap="wrap">
              {Object.values(U).map((value) => (
                <Button
                  key={value}
                  label={t(`understanding.${value}`)}
                  variant={current.response === value ? "primary" : "secondary"}
                  isDisabled={action.busy || !current.active || Boolean(current.response)}
                  onClick={() => {
                    void action.run({
                      kind: A.UNDERSTANDING,
                      sessionId: view.id,
                      expectedRevision: view.revision,
                      roundId: current.id,
                      value,
                    });
                  }}
                />
              ))}
            </HStack>
          ) : null}
        </section>
      ) : null}
      {!teacher
        ? view.rounds
            .filter((r) => r.kind === K.OBJECTIVE)
            .map((r) => {
              const delivery = runtime.deliveries.find((s) => s.id && r.sessionId === s.id);
              return delivery ? (
                <AssessmentRuntimeContext.Provider key={delivery.id} value={runtime}>
                  <LearnerAssessmentRuntime sessionId={delivery.id} />
                </AssessmentRuntimeContext.Provider>
              ) : null;
            })
        : null}
      <ol className="divide-y divide-border">
        {view.rounds.map((r) => (
          <li key={r.id} className="space-y-2 py-3">
            <p>
              {t("round", { number: r.number })} · {t(`kinds.${r.kind}`)} ·{" "}
              {t(r.state === "open" ? "active" : "closed")}
            </p>
            {r.aggregate ? (
              <>
                <p className="text-sm">{t("responses", { count: r.aggregate.count })}</p>
                {r.kind === K.OBJECTIVE ? (
                  <p>{t("correct", { count: r.aggregate.correct })}</p>
                ) : (
                  <ul>
                    {Object.values(U).map((value) => (
                      <li key={value}>
                        {t(`understanding.${value}`)}: {r.aggregate?.understanding[value]}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : null}
          </li>
        ))}
      </ol>
      {action.error ? (
        <p role="alert" className="text-danger">
          {t(`errors.${action.error}`)}
        </p>
      ) : null}
    </section>
  );
}
