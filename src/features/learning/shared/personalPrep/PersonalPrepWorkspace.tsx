"use client";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { HStack } from "@astryxdesign/core/Stack";
import { Grid } from "@astryxdesign/core/Grid";
import {
  PREP_ACTIONS as A,
  PREP_TASK_STATES as S,
  PREP_REASONS,
} from "@/entities/learning/personalization/examPrep.constants";
import type { PrepQuotas } from "@/entities/learning/personalization/examPrep.types";
import { buildUrl } from "@/shared/lib/url";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
import { LearnerDataChoices } from "../../learner/personal/LearnerDataChoices";
import { usePersonalPrep } from "./PersonalPrepContext";
import { usePrepAction } from "./usePrepAction";
import { PrepNotice } from "./PrepNotice";
import { ExamGoalEditor } from "./ExamGoalEditor";
import { PersonalToday } from "./PersonalToday";
import { PrepTaskSession } from "./PrepTaskSession";
import { PrepMistakes } from "./PrepMistakes";
import { PrepMockExam } from "./PrepMockExam";
const NEW_GOAL = "new-goal";
export function PersonalPrepWorkspace() {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    locale = useLocale(),
    f = useFormatter(),
    action = usePrepAction(),
    query = useSearchParams();
  const [editing, setEditing] = useState<string | null>(null),
    [selected, setSelected] = useState(""),
    [clear, setClear] = useState(false),
    [clock, setClock] = useState(prep.getNow()),
    [quotas, setQuotas] = useState<PrepQuotas>({ ...prep.quotas });
  const goals = prep.goals.filter((g) => !g.archived),
    goal = goals.find((g) => g.id === selected) ?? goals[0],
    task = prep.tasks.find((v) => v.id === query.get("task")),
    taskGoal = task && prep.goals.find((g) => g.id === task.goalId && !g.archived);
  if (editing)
    return (
      <ExamGoalEditor
        key={prep.actor.userId + ":" + editing}
        goal={goals.find((g) => g.id === editing)}
        onClose={(id) => {
          setEditing(null);
          if (id) setSelected(id);
        }}
      />
    );
  if (query.has("task"))
    return task && taskGoal ? (
      <PrepTaskSession task={task} goal={taskGoal} />
    ) : (
      <p>{t("sourceUnavailable")}</p>
    );
  const coverage = goal && prep.coverage(goal),
    capacity = goal && prep.capacity(goal),
    tasks = prep.tasks
      .filter((v) => v.goalId === goal?.id)
      .sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999")),
    items = goal ? prep.items(goal) : [],
    recommendations = goal ? prep.recommendations(goal) : [];
  return (
    <section className="min-w-0 space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-fg-muted">{t("intro")}</p>
        <HStack gap={2} wrap="wrap">
          <Button
            variant="primary"
            label={t("createGoal")}
            isDisabled={!prep.actor.available || prep.actor.guest || !prep.sourceChoices.length}
            onClick={() => setEditing(NEW_GOAL)}
          />
          <Button label={t("openPacks")} href={STUDY_PACK_ROUTES.learning} />
          <Button label={t("openRecall")} href={R.review} />
        </HStack>
        {!prep.sourceChoices.length ? <p className="text-sm">{t("noSources")}</p> : null}
      </header>
      <PersonalToday />
      <PrepNotice result={action.result} />
      {goal && coverage && capacity ? (
        <section className="min-w-0 space-y-5">
          <Selector
            label={t("selectGoal")}
            value={goal.id}
            onChange={setSelected}
            options={goals.map((g) => ({ value: g.id, label: g.subject }))}
          />
          <header className="space-y-2">
            <h2 className="text-xl font-semibold">{goal.subject}</h2>
            <p className="text-sm">
              {formatDateTime(goal.examAt, locale, undefined, goal.timezone)} · {goal.timezone}
            </p>
            <p className="text-xs text-fg-muted">
              {t("goalAssumptions", {
                minutes: goal.dailyMinutes,
                estimate: goal.minutesPerItem,
                reserve: goal.reservePercent,
              })}
            </p>
            {goal.targetPercent !== null ? (
              <p className="text-sm">{t("target", { count: goal.targetPercent })}</p>
            ) : null}
            <HStack gap={2} wrap="wrap">
              <Button size="sm" label={t("editGoal")} onClick={() => setEditing(goal.id)} />
              <Button
                size="sm"
                variant="primary"
                label={t("replan")}
                isDisabled={action.pending}
                onClick={() => {
                  void action.run({ kind: A.REPLAN, goalId: goal.id, expectedRevision: goal.revision });
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                label={t("archive")}
                isDisabled={action.pending}
                onClick={() => {
                  void action.run({ kind: A.ARCHIVE, goalId: goal.id, expectedRevision: goal.revision });
                }}
              />
            </HStack>
          </header>
          <section className="space-y-3 rounded-control bg-info-subtle p-4">
            <p className="text-sm">
              {t("capacity", {
                count: coverage.counts.unattempted,
                days: capacity.days,
                total: f.number(capacity.total),
                reserve: f.number(capacity.reserve),
                available: f.number(capacity.availableNew),
                required: f.number(capacity.required),
              })}
            </p>
            <p className="text-sm">
              {t("unscheduled", {
                count: goal.unscheduledNew.length,
                reviews: goal.unscheduledReview.length,
              })}
            </p>
            {tasks.some((v) => !v.date) ? (
              <p className="text-sm text-warning">{t("unscheduledTask")}</p>
            ) : null}
            <p className="text-xs text-fg-muted">{t("estimateNote")}</p>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">{t("coverage")}</h2>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(coverage.counts).map(([key, value]) => (
                <section key={key}>
                  <dt className="text-sm text-fg-muted">
                    {t(
                      `coverageStates.${key === "unattempted" ? "unattempted" : key === "needsReview" ? "needsReview" : key === "practiced" ? "practiced" : "delayedPassed"}`,
                    )}
                  </dt>
                  <dd className="text-xl font-semibold">{value}</dd>
                </section>
              ))}
            </dl>
            <p className="text-sm">
              {t("accuracy", {
                value:
                  coverage.accuracy === null
                    ? t("insufficient")
                    : f.number(coverage.accuracy / 100, { style: "percent", maximumFractionDigits: 1 }),
                count: coverage.evaluatedCount,
              })}
            </p>
            <p className="text-sm text-fg-muted">
              {t("confidenceSummary", {
                count: coverage.confidenceCount,
                certain: coverage.certainCount,
                manual: coverage.manualCount,
              })}
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">{t("tasks")}</h2>
            <p className="text-sm text-fg-muted">{t("replanNote")}</p>
            <ul className="divide-y divide-border">
              {tasks.map((v) => (
                <li key={v.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
                  <section className="min-w-0">
                    <h3 className="font-medium">
                      {t(`taskKinds.${v.kind}`)} · {v.date ?? t("notScheduled")}
                    </h3>
                    <p className="text-xs text-fg-muted">
                      {t("taskMeta", {
                        count: v.itemKeys.length,
                        minutes: v.estimatedMinutes,
                        done: v.completed.length,
                        state: t(`taskStates.${v.state}`),
                      })}
                    </p>
                  </section>
                  <Button
                    size="sm"
                    label={t(v.state === S.ACTIVE || v.state === S.PAUSED ? "resume" : "openTask")}
                    href={buildUrl("", R.studyPlan, undefined, { task: v.id })}
                  />
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">{t("recommendations")}</h2>
            <p className="text-sm text-fg-muted">
              {t(prep.actor.personalization ? "recommendationNote" : "consentOff")}
            </p>
            <ul className="divide-y divide-border">
              {recommendations.map((r) => (
                <li key={r.key} className="py-3 text-sm">
                  <p className="break-words">
                    {items.find((i) => i.key === r.key)?.title || t("sourceUnavailable")}
                  </p>
                  <p className="mt-1 text-xs text-fg-muted">{t(`reasons.${r.reason}`)}</p>
                </li>
              ))}
            </ul>
          </section>
          <PrepMistakes goal={goal} />
          <PrepMockExam key={goal.id} goal={goal} />
          <AssessmentRuntimeContext.Provider value={prep.runtime}>
            {goal.mockSessionIds.map((id) => (
              <LearnerAssessmentRuntime key={id} sessionId={id} />
            ))}
          </AssessmentRuntimeContext.Provider>
        </section>
      ) : null}
      <details className="space-y-4 rounded-card border border-border p-4">
        <summary className="cursor-pointer font-semibold">{t("privacyAndRules")}</summary>
        <LearnerDataChoices />
        <p className="text-sm text-fg-muted">{t("privacyNote")}</p>
        <Grid className="gap-3 sm:grid-cols-3">
          {Object.values(PREP_REASONS).map((key) => (
            <NumberInput
              key={key}
              label={t(`reasons.${key}`)}
              isWheelEnabled={false}
              value={quotas[key]}
              onChange={(v) => setQuotas({ ...quotas, [key]: Number(v) })}
            />
          ))}
        </Grid>
        <Button
          label={t("saveQuotas")}
          onClick={() => {
            void action.run({ kind: A.QUOTAS, value: quotas });
          }}
        />
        <Button variant="destructive" label={t("clearEvidence")} onClick={() => setClear(true)} />
      </details>
      <details className="space-y-3 rounded-control border border-border p-4">
        <summary className="cursor-pointer text-sm">{t("clockControls")}</summary>
        <p className="text-xs text-fg-muted">{t("clockNote")}</p>
        <TextInput label={t("clockInput")} value={clock} onChange={setClock} />
        <HStack gap={2} wrap="wrap">
          <Button
            label={t("applyClock")}
            isDisabled={!Number.isFinite(Date.parse(clock))}
            onClick={() => prep.setClock(new Date(clock).toISOString())}
          />
          <Button label={t("browserClock")} onClick={() => prep.setClock(null)} />
        </HStack>
      </details>
      <Dialog isOpen={clear} onOpenChange={setClear} purpose="form">
        <DialogHeader title={t("clearEvidence")} />
        <section className="space-y-4 p-4">
          <p>{t("clearNote")}</p>
          <HStack gap={2} wrap="wrap">
            <Button label={t("cancel")} onClick={() => setClear(false)} />
            <Button
              variant="destructive"
              label={t("confirmClear")}
              isDisabled={action.pending}
              onClick={async () => {
                const result = await action.run({ kind: A.CLEAR, confirmed: true });
                if (result?.ok) setClear(false);
              }}
            />
          </HStack>
        </section>
      </Dialog>
    </section>
  );
}
