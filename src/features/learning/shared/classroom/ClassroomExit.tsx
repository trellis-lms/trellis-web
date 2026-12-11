"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextArea } from "@astryxdesign/core/TextArea";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/Stack";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { ClassroomView } from "@/entities/learning/classroom/classroom.selectors";
import {
  CLASSROOM_ACTIONS as A,
  CLASSROOM_EXIT_POLICIES as P,
  CLASSROOM_LIMITS as L,
} from "@/entities/learning/classroom/classroom.constants";
import { formatDateTime } from "@/shared/lib/format";
import { useClassroom } from "./ClassroomContext";
import { useClassroomAction } from "./useClassroomAction";
export function ClassroomExit({
  view,
  area,
  refresh,
  page,
  onPage,
}: {
  view: ClassroomView;
  area: ContentArea;
  refresh: () => void;
  page: number;
  onPage: (page: number) => void;
}) {
  const api = useClassroom(),
    t = useTranslations("classroom"),
    locale = useLocale(),
    action = useClassroomAction(area, refresh),
    teacher = view.role === "teacher";
  const [first, setFirst] = useState(""),
    [second, setSecond] = useState(""),
    [minutes, setMinutes] = useState<number>(L.ROUND_MINUTES),
    [policy, setPolicy] = useState<string>(P.REJECT),
    [answers, setAnswers] = useState<string[]>([]);
  const exit = view.exit;
  return (
    <section className="space-y-4 border-t border-border pt-5">
      <h2 className="text-xl font-semibold">{t("exitTitle")}</h2>
      <p className="text-sm text-fg-muted">{t("exitNote")}</p>
      {teacher && view.active ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void action.run({
              kind: A.EXIT_CONFIG,
              sessionId: view.id,
              expectedRevision: view.revision,
              prompts: second.trim() ? [first, second] : [first],
              dueAt: new Date(
                Math.min(Date.parse(view.endsAt), Date.parse(api.now()) + minutes * L.MINUTE_MS),
              ).toISOString(),
              policy: policy === P.WHILE_OPEN ? P.WHILE_OPEN : P.REJECT,
            });
          }}
        >
          <TextArea label={t("firstPrompt")} value={first} onChange={setFirst} maxLength={L.TEXT} />
          <TextArea
            label={t("secondPrompt")}
            value={second}
            onChange={setSecond}
            maxLength={L.TEXT}
            isOptional
          />
          <NumberInput
            label={t("exitMinutes")}
            value={minutes}
            onChange={setMinutes}
            min={1}
            max={L.MINUTES}
            isIntegerOnly
          />
          <Selector
            label={t("latePolicy")}
            value={policy}
            onChange={setPolicy}
            options={Object.values(P).map((value) => ({ value, label: t(`policies.${value}`) }))}
          />
          <Button type="submit" label={t("publishExit")} isDisabled={action.busy} />
        </form>
      ) : null}
      {exit ? (
        <>
          <p className="text-sm">
            {t("due", { date: formatDateTime(exit.dueAt, locale) })} · {t(`policies.${exit.policy}`)}
          </p>
          <p>{t("exitCount", { count: exit.responseCount })}</p>
          {teacher ? (
            <>
              <ol className="space-y-2">
                {exit.prompts.map((prompt, i) => (
                  <li key={i}>{prompt}</li>
                ))}
              </ol>
              <ul className="divide-y divide-border">
                {exit.tickets?.map((ticket, i) => (
                  <li key={i} className="space-y-2 py-3">
                    <p className="font-medium">
                      {ticket.name} · {formatDateTime(ticket.at, locale)}
                      {ticket.late ? t("late") : null}
                    </p>
                    {ticket.answers.map((answer, j) => (
                      <p key={j} className="break-words whitespace-pre-wrap">
                        {answer}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
              <HStack gap={2} wrap="wrap">
                <Button label={t("previous")} isDisabled={page === 0} onClick={() => onPage(page - 1)} />
                <p>{t("page", { number: page + 1, total: exit.pages ?? 1 })}</p>
                <Button
                  label={t("next")}
                  isDisabled={page + 1 >= (exit.pages ?? 1)}
                  onClick={() => onPage(page + 1)}
                />
              </HStack>
            </>
          ) : exit.own ? (
            <section className="space-y-2">
              <p role="status">
                {t("exitSubmitted")}
                {exit.own.late ? t("late") : null}
              </p>
              {exit.prompts.map((prompt, i) => (
                <section key={i}>
                  <h3 className="font-medium">{prompt}</h3>
                  <p className="break-words whitespace-pre-wrap">{exit.own?.answers[i]}</p>
                </section>
              ))}
            </section>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void action.run({
                  kind: A.EXIT,
                  sessionId: view.id,
                  expectedRevision: view.revision,
                  editionId: exit.id,
                  answers: exit.prompts.map((_, i) => answers[i] ?? ""),
                });
              }}
            >
              {exit.prompts.map((prompt, i) => (
                <TextArea
                  key={i}
                  label={prompt}
                  value={answers[i] ?? ""}
                  onChange={(value) =>
                    setAnswers((a) => exit.prompts.map((_, j) => (j === i ? value : (a[j] ?? ""))))
                  }
                  maxLength={L.TEXT}
                  isDisabled={!view.active}
                />
              ))}
              <Button
                type="submit"
                label={t("submitExit")}
                isDisabled={
                  action.busy ||
                  !view.active ||
                  (exit.policy === P.REJECT && Date.parse(api.now()) >= Date.parse(exit.dueAt))
                }
              />
            </form>
          )}
        </>
      ) : (
        <p className="text-sm">{t("noExit")}</p>
      )}
      {action.error ? (
        <p role="alert" className="text-danger">
          {t(`errors.${action.error}`)}
        </p>
      ) : null}
    </section>
  );
}
