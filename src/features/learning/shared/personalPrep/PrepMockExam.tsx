"use client";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Grid } from "@astryxdesign/core/Grid";
import type { ExamGoal } from "@/entities/learning/personalization/examPrep.types";
import { PREP_ACTIONS } from "@/entities/learning/personalization/examPrep.constants";
import { usePersonalPrep } from "./PersonalPrepContext";
import { usePrepAction } from "./usePrepAction";
import { PrepNotice } from "./PrepNotice";
export function PrepMockExam({ goal }: { goal: ExamGoal }) {
  const prep = usePersonalPrep(),
    t = useTranslations("personalPrep"),
    action = usePrepAction(),
    [config, setConfig] = useState(
      goal.mock ?? {
        count: Math.min(20, goal.items.filter((i) => i.kind === "question").length),
        duration: 20,
        seed: goal.id,
        topics: [],
        groups: [],
      },
    ),
    [smaller, setSmaller] = useState(false),
    filters = prep.filters(goal),
    preview = prep.mockPreview(goal, config);
  return (
    <details className="min-w-0 space-y-4 rounded-card border border-border p-4">
      <summary className="cursor-pointer font-semibold">{t("mockExam")}</summary>
      <p className="text-sm text-fg-muted">{t("mockNote")}</p>
      <Grid className="gap-3 sm:grid-cols-3">
        <NumberInput
          label={t("questionCount")}
          isWheelEnabled={false}
          value={config.count}
          onChange={(v) => setConfig({ ...config, count: Number(v) })}
        />
        <NumberInput
          label={t("duration")}
          isWheelEnabled={false}
          value={config.duration}
          onChange={(v) => setConfig({ ...config, duration: Number(v) })}
        />
        <TextInput
          label={t("seed")}
          value={config.seed}
          onChange={(seed) => setConfig({ ...config, seed })}
        />
      </Grid>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("topics")}</legend>
        {filters.topics.map((topic) => (
          <CheckboxInput
            key={topic}
            label={topic}
            value={config.topics.includes(topic)}
            onChange={(checked) =>
              setConfig({
                ...config,
                topics: checked ? [...config.topics, topic] : config.topics.filter((v) => v !== topic),
              })
            }
          />
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("groups")}</legend>
        {filters.groups.map((group) => (
          <CheckboxInput
            key={group}
            label={group}
            value={config.groups.includes(group)}
            onChange={(checked) =>
              setConfig({
                ...config,
                groups: checked ? [...config.groups, group] : config.groups.filter((v) => v !== group),
              })
            }
          />
        ))}
      </fieldset>
      <p className="text-sm">
        {t("mockCount", { count: preview.selectedCount, eligible: preview.eligible })}
      </p>
      {preview.shortfall ? (
        <>
          <p role="status" className="text-sm text-warning">
            {t("mockShortfall", { count: preview.shortfall })}
          </p>
          <CheckboxInput label={t("allowSmaller")} value={smaller} onChange={setSmaller} />
        </>
      ) : null}
      <Button
        variant="primary"
        label={t("createMock")}
        isDisabled={action.pending || !preview.selectedCount || Boolean(preview.shortfall && !smaller)}
        onClick={() => {
          void action.run({
            kind: PREP_ACTIONS.MOCK,
            goalId: goal.id,
            expectedRevision: goal.revision,
            config,
            allowSmaller: smaller,
          });
        }}
      />
      <PrepNotice result={action.result} />
    </details>
  );
}
