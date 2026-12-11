"use client";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { InstructorRichTextField } from "@/features/learning/studio/shared/InstructorRichTextField";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useStudyPacks } from "../studyPacks/StudyPackContext";
import { useWorkbooks } from "./WorkbookContext";
import { WorkbookRubricEditor } from "./WorkbookRubricEditor";
import { WORKBOOK_BLOCKS as B } from "@/entities/learning/workbooks/workbook.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { WorkbookBlock } from "@/entities/learning/workbooks/workbook.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
export function WorkbookBlockEditor({
  block,
  bankId,
  area,
  onChange,
}: {
  block: WorkbookBlock;
  bankId: string;
  area: ContentArea;
  onChange: (block: WorkbookBlock) => void;
}) {
  const t = useTranslations("workbooks"),
    preview = useInstructorPreview(),
    api = useWorkbooks(),
    packs = useStudyPacks();
  if ("document" in block)
    return (
      <InstructorRichTextField
        id={block.id}
        label={t(`blocks.${block.kind}`)}
        value={block.document}
        assets={api.assets(area)}
        onChange={(document) => onChange({ ...block, document })}
      />
    );
  if (block.kind === B.CHECKLIST)
    return (
      <section className="space-y-3">
        {block.items.map((item, index) => (
          <section key={item.id} className="space-y-2">
            <TextInput
              label={t("left", { number: index + 1 })}
              value={item.label}
              onChange={(label) =>
                onChange({
                  ...block,
                  items: block.items.map((i) => (i.id === item.id ? { ...i, label } : i)),
                })
              }
            />
            <Button
              variant="ghost"
              label={t("remove")}
              onClick={() => onChange({ ...block, items: block.items.filter((i) => i.id !== item.id) })}
            />
          </section>
        ))}
        <Button
          variant="secondary"
          label={t("addItem")}
          onClick={() => {
            let n = 1;
            while (block.items.some((i) => i.id === `${block.id}:check-${n}`)) n++;
            onChange({ ...block, items: [...block.items, { id: `${block.id}:check-${n}`, label: "" }] });
          }}
        />
      </section>
    );
  const revisions = preview.model.questionBank.filter((q) => q.bankId === bankId).flatMap((q) => q.revisions);
  if (block.kind === B.QUESTION || block.kind === B.OPEN) {
    const question = revisions.find((r) => r.id === block.revisionId);
    return (
      <section className="space-y-3">
        <Selector
          label={t("question")}
          value={block.revisionId}
          options={[
            { value: "", label: t("select") },
            ...revisions
              .filter((r) => block.kind !== B.OPEN || r.payload.kind === QUESTION_KINDS.ESSAY)
              .map((r) => ({
                value: r.id,
                label: `${r.payload.prompt} · ${t("version", { number: r.number })}`,
              })),
          ]}
          onChange={(revisionId) => onChange({ ...block, revisionId, rubricId: undefined })}
        />
        {question?.payload.kind === QUESTION_KINDS.ESSAY ? (
          <>
            <Selector
              label={t("rubric")}
              value={block.rubricId ?? ""}
              options={[
                { value: "", label: t("select") },
                ...preview.model.gradingRubrics
                  .filter((r) => r.questionRevisionId === block.revisionId)
                  .map((r) => ({ value: r.id, label: t("version", { number: r.number }) })),
              ]}
              onChange={(rubricId) => onChange({ ...block, rubricId })}
            />
            <WorkbookRubricEditor
              key={block.revisionId}
              revisionId={block.revisionId}
              area={area}
              onCreated={(rubricId) => onChange({ ...block, rubricId })}
            />
          </>
        ) : null}
      </section>
    );
  }
  if (block.kind === B.RUBRIC)
    return (
      <Selector
        label={t("rubric")}
        value={block.rubricId}
        options={[
          { value: "", label: t("select") },
          ...preview.model.gradingRubrics
            .filter((r) => revisions.some((q) => q.id === r.questionRevisionId))
            .map((r) => ({
              value: r.id,
              label: `${revisions.find((q) => q.id === r.questionRevisionId)?.payload.prompt} · ${t("version", { number: r.number })}`,
            })),
        ]}
        onChange={(rubricId) => onChange({ ...block, rubricId })}
      />
    );
  if (block.kind === B.RECALL) {
    const candidates = packs.candidates(area).filter((c) => c.item.kind === "recall");
    return (
      <Selector
        label={t("recall")}
        value={
          candidates.find(
            (c) =>
              c.item.kind === "recall" &&
              c.item.itemId === block.itemId &&
              c.item.revision === block.revision,
          )?.key ?? ""
        }
        options={[
          { value: "", label: t("select") },
          ...candidates.map((c) => ({ value: c.key, label: c.title })),
        ]}
        onChange={(key) => {
          const item = candidates.find((c) => c.key === key)?.item;
          if (item?.kind === "recall") onChange({ ...item, id: block.id, kind: B.RECALL });
        }}
      />
    );
  }
  const resources = packs.candidates(area).filter((c) => c.item.kind === "resource");
  return (
    <section className="space-y-3">
      <Selector
        label={t("resource")}
        value={
          resources.find(
            (c) =>
              c.item.kind === "resource" &&
              c.item.resourceId === block.resourceId &&
              c.item.version === block.version,
          )?.key ?? ""
        }
        options={[
          { value: "", label: t("select") },
          ...resources.map((c) => ({
            value: c.key,
            label: `${c.title} · ${t("version", { number: c.version })}`,
          })),
        ]}
        onChange={(key) => {
          const item = resources.find((c) => c.key === key)?.item;
          if (item?.kind === "resource")
            onChange({ ...block, resourceId: item.resourceId, version: item.version });
        }}
      />
      {block.kind === B.IMAGE ? (
        <TextInput label={t("alt")} value={block.alt} onChange={(alt) => onChange({ ...block, alt })} />
      ) : null}
    </section>
  );
}
