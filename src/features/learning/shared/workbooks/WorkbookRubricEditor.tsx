"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import type { GradingRubric } from "@/entities/instructor/grading/grading.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { useWorkbooks } from "./WorkbookContext";
import { WORKBOOK_ACTIONS as A } from "@/entities/learning/workbooks/workbook.constants";
export function WorkbookRubricEditor({
  revisionId,
  area,
  onCreated,
}: {
  revisionId: string;
  area: ContentArea;
  onCreated: (id: string) => void;
}) {
  const api = useWorkbooks(),
    t = useTranslations("workbooks");
  const [criteria, setCriteria] = useState<GradingRubric["criteria"]>([
    { id: "criterion-1", label: "", description: "", max: 1 },
  ]);
  const [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  return (
    <section className="space-y-3 rounded-control border border-border p-3">
      <p className="text-xs text-fg-muted">{t("rubricNote")}</p>
      {criteria.map((c, index) => (
        <section key={c.id} className="space-y-2 border-b border-border pb-3">
          <TextInput
            label={t("criterion")}
            value={c.label}
            onChange={(label) => setCriteria(criteria.map((v) => (v.id === c.id ? { ...v, label } : v)))}
          />
          <TextArea
            label={t("criterionDescription")}
            value={c.description}
            onChange={(description) =>
              setCriteria(criteria.map((v) => (v.id === c.id ? { ...v, description } : v)))
            }
          />
          <TextInput
            label={t("maximum")}
            inputMode="decimal"
            value={String(c.max)}
            onChange={(value) =>
              setCriteria(criteria.map((v) => (v.id === c.id ? { ...v, max: Number(value) } : v)))
            }
          />
          <Button
            variant="ghost"
            label={t("remove")}
            onClick={() => setCriteria(criteria.filter((_, i) => i !== index))}
          />
        </section>
      ))}
      <Button
        variant="secondary"
        label={t("addItem")}
        onClick={() => {
          let n = 1;
          while (criteria.some((c) => c.id === `criterion-${n}`)) n++;
          setCriteria([...criteria, { id: `criterion-${n}`, label: "", description: "", max: 1 }]);
        }}
      />
      <Button
        label={t("rubricCreate")}
        isDisabled={busy}
        onClick={async () => {
          setBusy(true);
          const result = await api.run(
            { kind: A.RUBRIC, questionRevisionId: revisionId, criteria },
            api.generation(area),
            area,
          );
          setBusy(false);
          if (result.ok && result.rubricId) {
            onCreated(result.rubricId);
            setError(null);
          } else if (!result.ok) setError(t(`errors.${result.error}`));
        }}
      />
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
