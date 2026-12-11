"use client";
import { useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import type { RuntimeResponse } from "@/entities/learning/assessment/assessmentRuntime.types";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
type Question = NonNullable<LearnerDelivery["history"][number]["questions"]>[number];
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
        {matching.left.map((left, index) => (
          <Selector
            key={left.id}
            label={left.text || t("pair", { number: index + 1 })}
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
        ))}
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
            {index + 1}. {items.find((i) => i.id === id)?.text}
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
