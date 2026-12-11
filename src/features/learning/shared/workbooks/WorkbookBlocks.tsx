"use client";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import {
  WORKBOOK_BLOCKS as B,
  SELF_REVIEW_STATES as S,
} from "@/entities/learning/workbooks/workbook.constants";
import type { WorkbookView, WorkbookProgress } from "@/entities/learning/workbooks/workbook.types";
export function WorkbookBlocks({
  view,
  progress,
  onChange,
  question,
}: {
  view: WorkbookView;
  progress?: WorkbookProgress;
  onChange?: (value: WorkbookProgress) => void;
  question?: (revisionId: string) => ReactNode;
}) {
  const t = useTranslations("workbooks");
  const value = progress ?? { checks: [], selfReviews: [] },
    total = view.blocks.reduce((n, b) => n + (b.items?.length ?? 0), 0);
  return (
    <section className="min-w-0 space-y-4" aria-label={view.title}>
      <p className="text-sm text-fg-muted">{view.description}</p>
      <p className="text-xs text-fg-muted">{t("practiceNote")}</p>
      <p className="text-sm font-medium">{t("completion", { done: value.checks.length, total })}</p>
      {view.blocks.map((block) => (
        <section key={block.id} className="min-w-0 space-y-3 border-b border-border pb-4">
          {!block.available ? (
            <p className="text-sm text-fg-muted">{t("unavailable")}</p>
          ) : block.document ? (
            block.kind === B.EXPLANATION ? (
              <details>
                <summary className="cursor-pointer font-medium">{t("blocks.explanation")}</summary>
                <RichTextRenderer
                  value={block.document}
                  assets={block.assets}
                  unavailableLabel={t("unavailable")}
                  tableLabel={t("blocks.table")}
                />
              </details>
            ) : (
              <RichTextRenderer
                value={block.document}
                assets={block.assets}
                unavailableLabel={t("unavailable")}
                tableLabel={t("blocks.table")}
              />
            )
          ) : null}
          {block.kind === B.IMAGE && block.available && block.url ? (
            <WorkbookImage src={block.url} alt={block.alt ?? ""} />
          ) : null}
          {block.kind === B.RESOURCE && block.available ? (
            <>
              <h4 className="font-medium">{block.title}</h4>
              <p className="whitespace-pre-wrap">{block.body}</p>
              {block.url ? (
                <a
                  className="text-fg-brand underline"
                  href={block.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {block.title}
                </a>
              ) : null}
            </>
          ) : null}
          {block.kind === B.RECALL && block.available ? (
            <details>
              <summary className="cursor-pointer font-medium">{block.title}</summary>
              <p className="whitespace-pre-wrap">{block.body ?? t("unavailable")}</p>
            </details>
          ) : null}
          {block.items?.map((item) => (
            <CheckboxInput
              key={item.id}
              label={item.label}
              value={value.checks.includes(item.id)}
              isDisabled={!onChange}
              onChange={(checked) =>
                onChange?.({
                  ...value,
                  checks: checked ? [...value.checks, item.id] : value.checks.filter((id) => id !== item.id),
                })
              }
            />
          ))}
          {block.revisionId ? (
            question ? (
              question(block.revisionId)
            ) : (
              <h4 className="font-medium whitespace-pre-wrap">{block.title ?? t("unavailable")}</h4>
            )
          ) : null}
          {block.rubric ? (
            <fieldset className="space-y-3">
              <legend className="font-semibold">
                {t("selfReview")} · {t("version", { number: block.rubric.number })}
              </legend>
              {block.rubric.criteria.map((criterion) => {
                const rubric = block.rubric;
                if (!rubric) return null;
                const review = value.selfReviews.find((r) => r.rubricId === rubric.id),
                  current = review?.criteria.find((c) => c.criterionId === criterion.id) ?? {
                    criterionId: criterion.id,
                    state: S.NONE,
                    note: "",
                  };
                const update = (next: typeof current) =>
                  onChange?.({
                    ...value,
                    selfReviews: [
                      ...value.selfReviews.filter((r) => r.rubricId !== rubric.id),
                      {
                        rubricId: rubric.id,
                        criteria: rubric.criteria.map((c) =>
                          c.id === criterion.id
                            ? next
                            : (review?.criteria.find((v) => v.criterionId === c.id) ?? {
                                criterionId: c.id,
                                state: S.NONE,
                                note: "",
                              }),
                        ),
                      },
                    ],
                  });
                return (
                  <section key={criterion.id} className="space-y-2">
                    <h5 className="font-medium">{criterion.label}</h5>
                    <p className="text-sm text-fg-muted">{criterion.description}</p>
                    <Selector
                      label={criterion.label}
                      value={current.state}
                      isDisabled={!onChange}
                      options={Object.values(S).map((state) => ({
                        value: state,
                        label: t(`selfStates.${state}`),
                      }))}
                      onChange={(v) => {
                        const state = Object.values(S).find((s) => s === v);
                        if (state) update({ ...current, state });
                      }}
                    />
                    <TextArea
                      label={t("selfNote")}
                      value={current.note}
                      isDisabled={!onChange}
                      onChange={(note) => update({ ...current, note })}
                    />
                  </section>
                );
              })}
            </fieldset>
          ) : null}
        </section>
      ))}
    </section>
  );
}
function WorkbookImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  const t = useTranslations("workbooks");
  return failed ? (
    <a className="text-fg-brand underline" href={src} target="_blank" rel="noopener noreferrer nofollow">
      {alt || t("unavailable")}
    </a>
  ) : (
    <Image
      src={src}
      alt={alt}
      width={800}
      height={480}
      unoptimized
      onError={() => setFailed(true)}
      className="h-auto max-w-full rounded-control"
    />
  );
}
