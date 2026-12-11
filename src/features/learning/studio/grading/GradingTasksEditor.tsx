"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import type {
  GradingDraft,
  GradingRubric,
  GradingSubmission,
} from "@/entities/instructor/grading/grading.types";
import { useWorkbooks } from "@/features/learning/shared/workbooks/WorkbookContext";
import { REVISION_ACTIONS } from "@/entities/learning/revisions/revision.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
export function GradingTasksEditor({
  draft,
  rubric,
  submission,
  onChange,
}: {
  draft: GradingDraft;
  rubric: GradingRubric;
  submission: GradingSubmission;
  onChange: (draft: Partial<GradingDraft>) => void;
}) {
  const t = useTranslations("workbooks"),
    api = useWorkbooks();
  const [title, setTitle] = useState(""),
    [templateId, setTemplateId] = useState(""),
    [status, setStatus] = useState<string | null>(null);
  const tasks = draft.tasks ?? [],
    templates = api.templates.filter((v) =>
      v.tasks.every((t) => rubric.criteria.some((c) => c.id === t.criterionId)),
    );
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{t("tasks")}</h3>
      {tasks.map((task) => (
        <section key={task.id} className="space-y-2 border-b border-border pb-3">
          <Selector
            label={t("criterion")}
            value={task.criterionId}
            options={rubric.criteria.map((c) => ({ value: c.id, label: c.label }))}
            onChange={(criterionId) =>
              onChange({ tasks: tasks.map((v) => (v.id === task.id ? { ...v, criterionId } : v)) })
            }
          />
          <TextArea
            label={t("task")}
            value={task.text}
            onChange={(text) =>
              onChange({ tasks: tasks.map((v) => (v.id === task.id ? { ...v, text } : v)) })
            }
          />
          <Button
            label={t("remove")}
            variant="ghost"
            onClick={() => onChange({ tasks: tasks.filter((v) => v.id !== task.id) })}
          />
        </section>
      ))}
      <Button
        label={t("addItem")}
        variant="secondary"
        onClick={() => {
          let n = 1;
          while (tasks.some((t) => t.id === `${submission.id}:task-${n}`)) n++;
          onChange({
            tasks: [
              ...tasks,
              { id: `${submission.id}:task-${n}`, criterionId: rubric.criteria[0]?.id ?? "", text: "" },
            ],
          });
        }}
      />
      <TextInput label={t("templateName")} value={title} onChange={setTitle} />
      <Button
        label={t("saveTemplate")}
        variant="secondary"
        isDisabled={!title.trim()}
        onClick={async () => {
          const area = CONTENT_AREAS.TEACHING;
          const result = await api.revise(
            {
              kind: REVISION_ACTIONS.TEMPLATE,
              submissionId: submission.id,
              expectedRevision: submission.revision,
              title,
              feedback: draft.feedback,
              tasks: tasks.map(({ criterionId, text }) => ({ criterionId, text })),
            },
            api.generation(area),
            area,
          );
          setStatus(result.ok ? t("actionSaved") : t(`errors.${result.error}`));
        }}
      />
      {templates.length ? (
        <HStack className="flex flex-wrap items-end gap-2">
          <Selector
            label={t("template")}
            value={templateId}
            options={[
              { value: "", label: t("select") },
              ...templates.map((v) => ({ value: v.id, label: v.title })),
            ]}
            onChange={setTemplateId}
          />
          <Button
            label={t("applyTemplate")}
            variant="secondary"
            isDisabled={!templateId}
            onClick={() => {
              const template = templates.find((v) => v.id === templateId);
              if (template)
                onChange({
                  feedback: template.feedback,
                  tasks: template.tasks.map((v, i) => ({
                    ...v,
                    id: `${submission.id}:template-${template.id}:${i}`,
                  })),
                });
            }}
          />
        </HStack>
      ) : null}
      {status ? (
        <p role="status" className="text-sm">
          {status}
        </p>
      ) : null}
    </section>
  );
}
