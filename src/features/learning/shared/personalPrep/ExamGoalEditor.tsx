"use client";
import type { ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { useState } from "react";
import { useTranslations, useFormatter } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack } from "@astryxdesign/core/Stack";
import type { ExamGoal, PrepGoalDraft } from "@/entities/learning/personalization/examPrep.types";
import {
  PREP_ACTIONS as A,
  PREP_DEFAULT_ZONE,
  PREP_LIMITS as L,
} from "@/entities/learning/personalization/examPrep.constants";
import { localDate, addDate, examInstant } from "@/entities/learning/personalization/examPrep.time";
import { prepCapacity } from "@/entities/learning/personalization/examPrep.scheduler";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useWorkspaceNavigation } from "../WorkspaceNavigationContext";
import { usePersonalPrep } from "./PersonalPrepContext";
import { usePrepAction } from "./usePrepAction";
import { PrepNotice } from "./PrepNotice";
function isLocalDateTime(value: string): value is ISODateTimeString {
  const n = Date.parse(value + ":00Z");
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
    Number.isFinite(n) &&
    new Date(n).toISOString().slice(0, 16) === value
  );
}
const NEW_EXAM_SEED = "personal-exam";
export function ExamGoalEditor({ goal, onClose }: { goal?: ExamGoal; onClose: (id?: string) => void }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    f = useFormatter(),
    action = usePrepAction(),
    navigation = useWorkspaceNavigation();
  const [initial] = useState<PrepGoalDraft>(() =>
    goal
      ? structuredClone(goal)
      : {
          subject: "",
          examLocal: addDate(localDate(prep.getNow(), PREP_DEFAULT_ZONE), 10) + "T09:00",
          timezone: PREP_DEFAULT_ZONE,
          source: prep.sourceChoices[0]?.source ?? { kind: "bank", bankId: "" },
          dailyMinutes: L.DEFAULT_MINUTES,
          minutesPerItem: L.DEFAULT_ESTIMATE,
          reservePercent: L.DEFAULT_RESERVE,
          format: "",
          targetPercent: null,
          mock: null,
        },
  );
  const [draft, setDraft] = useState(initial),
    [expectedRevision] = useState(goal?.revision ?? 0),
    [discard, setDiscard] = useState(false);
  const selected = prep.sourceChoices.find((c) => JSON.stringify(c.source) === JSON.stringify(draft.source)),
    count = goal?.items.length ?? selected?.count ?? 0,
    instant = examInstant(draft.examLocal, draft.timezone);
  const capacity =
    instant.at && instant.at > prep.getNow()
      ? prepCapacity({ ...draft, examAt: instant.at }, prep.getNow(), count)
      : null;
  function change(next: PrepGoalDraft) {
    setDraft(next);
    navigation?.markDirty(R.studyPlan, JSON.stringify(next) !== JSON.stringify(initial));
  }
  return (
    <section className="min-w-0 space-y-5">
      <h2 className="text-xl font-semibold">{t(goal ? "editGoal" : "createGoal")}</h2>
      <Grid className="gap-4 sm:grid-cols-2">
        <TextInput
          label={t("subject")}
          value={draft.subject}
          onChange={(subject) => change({ ...draft, subject })}
        />
        <Selector
          label={t("source")}
          value={selected?.key ?? ""}
          onChange={(key) => {
            const choice = prep.sourceChoices.find((c) => c.key === key);
            if (choice) change({ ...draft, source: choice.source });
          }}
          options={prep.sourceChoices.map((c) => ({
            value: c.key,
            label: t("sourceLabel", { title: c.title, count: c.count }),
          }))}
        />
        <DateTimeInput
          label={t("examLocal")}
          value={isLocalDateTime(draft.examLocal) ? draft.examLocal : undefined}
          onChange={(examLocal) => change({ ...draft, examLocal: examLocal ?? "" })}
        />
        <TextInput
          label={t("timezone")}
          value={draft.timezone}
          onChange={(timezone) => change({ ...draft, timezone })}
        />
        <NumberInput
          label={t("dailyMinutes")}
          isWheelEnabled={false}
          value={draft.dailyMinutes}
          onChange={(v) => change({ ...draft, dailyMinutes: Number(v) })}
        />
        <NumberInput
          label={t("minutesPerItem")}
          isWheelEnabled={false}
          value={draft.minutesPerItem}
          onChange={(v) => change({ ...draft, minutesPerItem: Number(v) })}
        />
        <NumberInput
          label={t("reservePercent")}
          isWheelEnabled={false}
          value={draft.reservePercent}
          onChange={(v) => change({ ...draft, reservePercent: Number(v) })}
        />
        <NumberInput
          label={t("targetPercent")}
          isWheelEnabled={false}
          hasClear
          value={draft.targetPercent}
          onChange={(v) => change({ ...draft, targetPercent: v })}
        />
        <TextInput
          label={t("format")}
          value={draft.format}
          onChange={(format) => change({ ...draft, format })}
        />
      </Grid>
      <p className="text-sm text-fg-muted">{t("estimateNote")}</p>
      {capacity ? (
        <section className="space-y-2 rounded-control bg-info-subtle p-4">
          <p>
            {t("capacity", {
              count,
              days: capacity.days,
              total: f.number(capacity.total),
              reserve: f.number(capacity.reserve),
              available: f.number(capacity.availableNew),
              required: f.number(capacity.required),
            })}
          </p>
          <p>{t(capacity.shortfall ? "shortfall" : "feasible", { minutes: f.number(capacity.shortfall) })}</p>
        </section>
      ) : null}
      <CheckboxInput
        label={t("scheduleMock")}
        value={Boolean(draft.mock)}
        onChange={(checked) =>
          change({
            ...draft,
            mock: checked
              ? {
                  count: Math.min(20, Math.max(1, count)),
                  duration: 20,
                  seed: draft.subject || NEW_EXAM_SEED,
                  topics: [],
                  groups: [],
                }
              : null,
          })
        }
      />
      {draft.mock ? (
        <Grid className="gap-4 sm:grid-cols-2">
          <NumberInput
            label={t("questionCount")}
            isWheelEnabled={false}
            value={draft.mock.count}
            onChange={(v) => {
              if (draft.mock) change({ ...draft, mock: { ...draft.mock, count: Number(v) } });
            }}
          />
          <NumberInput
            label={t("duration")}
            isWheelEnabled={false}
            value={draft.mock.duration}
            onChange={(v) => {
              if (draft.mock) change({ ...draft, mock: { ...draft.mock, duration: Number(v) } });
            }}
          />
        </Grid>
      ) : null}
      <PrepNotice result={action.result} />
      <HStack gap={2} wrap="wrap">
        <Button
          variant="primary"
          label={t("saveGoal")}
          isLoading={action.pending}
          isDisabled={!selected || !count}
          onClick={async () => {
            const result = await action.run({
              kind: A.SAVE,
              goalId: goal?.id ?? null,
              expectedRevision,
              draft,
            });
            if (result?.ok) {
              navigation?.markDirty(R.studyPlan, false);
              onClose(result.goalId);
            }
          }}
        />
        <Button
          variant="secondary"
          label={t("cancel")}
          isDisabled={action.pending}
          onClick={() => {
            if (JSON.stringify(draft) === JSON.stringify(initial)) onClose();
            else setDiscard(true);
          }}
        />
      </HStack>
      <Dialog isOpen={discard} onOpenChange={setDiscard} purpose="form">
        <DialogHeader title={t("discardTitle")} />
        <section className="space-y-4 p-4">
          <p>{t("discardNote")}</p>
          <HStack gap={2} wrap="wrap">
            <Button label={t("keepEditing")} onClick={() => setDiscard(false)} />
            <Button
              variant="destructive"
              label={t("discard")}
              onClick={() => {
                navigation?.markDirty(R.studyPlan, false);
                onClose();
              }}
            />
          </HStack>
        </section>
      </Dialog>
    </section>
  );
}
