"use client";
import { useEffect, useEffectEvent, useReducer } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack } from "@astryxdesign/core/Stack";
import type { PrepTask, ExamGoal } from "@/entities/learning/personalization/examPrep.types";
import {
  PREP_ACTIONS as A,
  PREP_TASK_STATES as S,
  PREP_LIMITS as L,
} from "@/entities/learning/personalization/examPrep.constants";
import { safePackUrl } from "@/entities/learning/studyPacks/studyPack.sources";
import { PACK_ITEM_KINDS } from "@/entities/learning/studyPacks/studyPack.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
import { usePersonalPrep } from "./PersonalPrepContext";
import { usePrepAction } from "./usePrepAction";
import { PrepNotice } from "./PrepNotice";
export function PrepTaskSession({ task, goal }: { task: PrepTask; goal: ExamGoal }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    f = useFormatter(),
    action = usePrepAction(),
    [, tick] = useReducer((n: number) => n + 1, 0);
  const onVisibility = useEffectEvent(() => {
    if (document.visibilityState === "hidden" && task.state === S.ACTIVE)
      void action.run({ kind: A.PAUSE, taskId: task.id, expectedRevision: task.revision });
  });
  useEffect(() => {
    const timer = window.setInterval(tick, L.SECOND_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);
  const elapsed =
      task.activeSeconds +
      (task.activeSince
        ? Math.max(0, Math.floor((Date.parse(prep.getNow()) - Date.parse(task.activeSince)) / L.SECOND_MS))
        : 0),
    items = prep.items(goal).filter((i) => task.itemKeys.includes(i.key));
  return (
    <section className="min-w-0 space-y-5">
      <Button variant="ghost" label={t("backPlan")} href={R.studyPlan} />
      <header>
        <h1 className="text-2xl font-semibold">
          {goal.subject} · {t(`taskKinds.${task.kind}`)}
        </h1>
        <p className="mt-2 text-sm">
          {t(`taskStates.${task.state}`)} ·{" "}
          {t("activeTime", { minutes: f.number(elapsed / 60, { maximumFractionDigits: 1 }) })}
        </p>
        <p className="mt-2 text-sm text-fg-muted">{t("completionNote")}</p>
      </header>
      <HStack gap={2} wrap="wrap">
        <Button
          variant="primary"
          label={t(task.state === S.PAUSED ? "resume" : "startTask")}
          isDisabled={action.pending || task.state === S.ACTIVE || task.state === S.DONE}
          onClick={() => {
            void action.run({ kind: A.START, taskId: task.id, expectedRevision: task.revision });
          }}
        />
        <Button
          label={t("pause")}
          isDisabled={action.pending || task.state !== S.ACTIVE}
          onClick={() => {
            void action.run({ kind: A.PAUSE, taskId: task.id, expectedRevision: task.revision });
          }}
        />
        <Button
          variant="secondary"
          label={t("finish")}
          isDisabled={action.pending || task.state !== S.ACTIVE}
          onClick={() => {
            void action.run({ kind: A.FINISH, taskId: task.id, expectedRevision: task.revision });
          }}
        />
      </HStack>
      <PrepNotice result={action.result} />
      {task.state === S.ACTIVE || task.state === S.DONE ? (
        <ul className="divide-y divide-border rounded-card border border-border px-4">
          {items.map((item) => (
            <li key={item.key} className="min-w-0 space-y-3 py-4">
              <h2 className="font-medium break-words">
                {item.available ? item.title : t("sourceUnavailable")}
              </h2>
              {item.body && item.available ? (
                item.kind === PACK_ITEM_KINDS.RECALL ? (
                  <details>
                    <summary className="cursor-pointer">{t("reveal")}</summary>
                    <p className="mt-2 break-words whitespace-pre-wrap">{item.body}</p>
                  </details>
                ) : (
                  <p className="text-sm break-words whitespace-pre-wrap">{item.body}</p>
                )
              ) : null}
              {item.kind === PACK_ITEM_KINDS.RESOURCE && safePackUrl(item.body) ? (
                <Button
                  size="sm"
                  label={t("openResource")}
                  href={item.body}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ) : null}
              <CheckboxInput
                label={t("manualCheck")}
                value={task.completed.some((c) => c.key === item.key)}
                isDisabled={action.pending || task.state !== S.ACTIVE || !item.available}
                onChange={(checked) => {
                  void action.run({
                    kind: A.CHECK,
                    taskId: task.id,
                    expectedRevision: task.revision,
                    itemKey: item.key,
                    checked,
                  });
                }}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {task.sessionId ? (
        <fieldset disabled={task.state !== S.ACTIVE} className="min-w-0">
          <AssessmentRuntimeContext.Provider value={prep.runtime}>
            <LearnerAssessmentRuntime sessionId={task.sessionId} />
          </AssessmentRuntimeContext.Provider>
        </fieldset>
      ) : null}
    </section>
  );
}
