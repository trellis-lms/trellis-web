"use client";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { QUESTION_KINDS as K } from "@/entities/learning/studio/studio.constants";
import { QUESTION_MAX_OPTIONS } from "@/entities/learning/assessment/question.constants";
import type { QuestionFormValue } from "@/entities/instructor/questions/questionAuthoring.types";
export function StructuredQuestionEditor({
  value,
  onChange,
}: {
  value: QuestionFormValue;
  onChange: (value: Partial<QuestionFormValue>) => void;
}) {
  const t = useTranslations("workbooks");
  const matching = value.kind === K.MATCHING;
  const rows = matching ? (value.matching?.left ?? []) : (value.ordering?.items ?? []);
  return (
    <fieldset className="min-w-0 space-y-3 rounded-control border border-border p-4">
      <legend>{t(matching ? "matching" : "ordering")}</legend>
      <p className="text-sm text-fg-muted">{t("structuredNote")}</p>
      {rows.map((row, index) => (
        <section key={row.id} className="space-y-3 border-b border-border pb-3">
          <TextInput
            label={t("left", { number: index + 1 })}
            value={row.text}
            onChange={(text) =>
              matching
                ? onChange({
                    matching: {
                      left: rows.map((r) => (r.id === row.id ? { ...r, text } : r)),
                      right: value.matching?.right ?? [],
                      answer: value.matching?.answer ?? [],
                    },
                  })
                : onChange({
                    ordering: {
                      items: rows.map((r) => (r.id === row.id ? { ...r, text } : r)),
                      answer: value.ordering?.answer ?? [],
                    },
                  })
            }
          />
          {matching ? (
            <TextInput
              label={t("right", { number: index + 1 })}
              value={value.matching?.right[index]?.text ?? ""}
              onChange={(text) => {
                if (value.matching)
                  onChange({
                    matching: {
                      ...value.matching,
                      right: value.matching.right.map((r, i) => (i === index ? { ...r, text } : r)),
                    },
                  });
              }}
            />
          ) : null}
          <Selector
            label={t(matching ? "pair" : "position", { number: index + 1 })}
            value={
              matching
                ? (value.matching?.answer.find((p) => p.leftId === row.id)?.rightId ?? "")
                : (value.ordering?.answer[index] ?? "")
            }
            options={[
              { value: "", label: t("select") },
              ...(matching ? (value.matching?.right ?? []) : rows).map((r) => ({
                value: r.id,
                label: r.text || r.id,
              })),
            ]}
            onChange={(id) =>
              matching
                ? onChange({
                    matching: {
                      left: rows,
                      right: value.matching?.right ?? [],
                      answer: [
                        ...(value.matching?.answer.filter((p) => p.leftId !== row.id) ?? []),
                        ...(id ? [{ leftId: row.id, rightId: id }] : []),
                      ],
                    },
                  })
                : onChange({
                    ordering: {
                      items: rows,
                      answer: rows.map((_, i) => (i === index ? id : (value.ordering?.answer[i] ?? ""))),
                    },
                  })
            }
          />
          <Button
            variant="ghost"
            label={t("remove")}
            onClick={() => {
              if (matching && value.matching) {
                const rightId = value.matching.right[index]?.id;
                onChange({
                  matching: {
                    left: rows.filter((r) => r.id !== row.id),
                    right: value.matching.right.filter((r) => r.id !== rightId),
                    answer: value.matching.answer.filter((p) => p.leftId !== row.id && p.rightId !== rightId),
                  },
                });
              } else if (value.ordering)
                onChange({
                  ordering: {
                    items: rows.filter((r) => r.id !== row.id),
                    answer: value.ordering.answer.filter((id) => id !== row.id),
                  },
                });
            }}
          />
        </section>
      ))}
      <Button
        variant="secondary"
        label={t("addItem")}
        isDisabled={rows.length >= QUESTION_MAX_OPTIONS}
        onClick={() => {
          let n = 1;
          while (rows.some((r) => r.id === `item-${n}`)) n++;
          const id = `item-${n}`;
          if (matching)
            onChange({
              matching: {
                left: [...rows, { id, text: "" }],
                right: [...(value.matching?.right ?? []), { id: `right-${n}`, text: "" }],
                answer: value.matching?.answer ?? [],
              },
            });
          else
            onChange({
              ordering: {
                items: [...rows, { id, text: "" }],
                answer: [...(value.ordering?.answer ?? []), id],
              },
            });
        }}
      />
    </fieldset>
  );
}
