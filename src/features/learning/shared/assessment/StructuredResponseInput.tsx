"use client";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import type { PaperQuestion, RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import { MathText } from "@/features/learning/shared/math/MathText";
type Question = PaperQuestion;
export function StructuredResponseInput({
  question,
  response,
  onChange,
  disabled,
}: {
  question: Question;
  response: RuntimeResponse;
  onChange: (value: RuntimeResponse) => void;
  disabled: boolean;
}) {
  const t = useTranslations("workbooks");
  const matching = question.matching;
  if (matching)
    return (
      <fieldset className="space-y-3">
        <legend className="sr-only">{question.prompt}</legend>
        {matching.left.map((left, index) => {
          // The control's own label takes plain text only, so the words a formula needs are drawn above it.
          const name = left.text || t("pair", { number: index + 1 });
          return (
            <div key={left.id} className="min-w-0 space-y-1">
              <MathText text={name} className="block text-sm font-medium break-words" />
              <Selector
                label={name}
                isLabelHidden
                width="100%"
                renderOption={(option) => <MathText text={option.label ?? option.value} />}
                renderValue={(option) => <MathText text={option.label ?? option.value} />}
                isDisabled={disabled}
                value={response.pairs?.find((p) => p.leftId === left.id)?.rightId ?? ""}
                options={[
                  { value: "", label: t("select") },
                  ...matching.right.map((r) => ({
                    value: r.id,
                    label: r.text,
                    isDisabled: response.pairs?.some((p) => p.leftId !== left.id && p.rightId === r.id),
                  })),
                ]}
                onChange={(rightId) =>
                  onChange({
                    ...response,
                    pairs: [
                      ...(response.pairs?.filter((p) => p.leftId !== left.id) ?? []),
                      ...(rightId ? [{ leftId: left.id, rightId }] : []),
                    ],
                  })
                }
              />
            </div>
          );
        })}
      </fieldset>
    );
  if (!question.ordering) return null;
  const items = question.ordering.items,
    order = response.orderedIds?.length ? response.orderedIds : items.map((i) => i.id);
  function move(index: number, offset: number) {
    const next = [...order],
      id = next[index];
    if (!id || index + offset < 0 || index + offset >= next.length) return;
    next.splice(index, 1);
    next.splice(index + offset, 0, id);
    onChange({ ...response, orderedIds: next });
  }
  return (
    <ol className="space-y-3">
      {order.map((id, index) => (
        <li key={id} className="space-y-2">
          <p>
            {index + 1}. <MathText text={items.find((i) => i.id === id)?.text ?? ""} />
          </p>
          <HStack className="flex flex-wrap gap-2">
            <Button
              label={t("up")}
              variant="secondary"
              isDisabled={disabled || index === 0}
              onClick={() => move(index, -1)}
            />
            <Button
              label={t("down")}
              variant="secondary"
              isDisabled={disabled || index === order.length - 1}
              onClick={() => move(index, 1)}
            />
          </HStack>
        </li>
      ))}
    </ol>
  );
}
