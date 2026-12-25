"use client";
import { useTranslations } from "next-intl";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import type { PickableClass } from "./classPosts.types";

const LOADING_HEIGHT = 72;

export type ClassPickerProps = {
  /** The class being written from: it comes first, so its tick is in sight. */
  classId: string;
  value: string[];
  onChange: (classIds: string[]) => void;
};

/** Which classes get the post. Without `classes` they are still on their way. */
export function ClassPicker({
  classId,
  classes,
  value,
  onChange,
}: ClassPickerProps & { classes: readonly PickableClass[] | undefined }) {
  const t = useTranslations("classPosts.compose");
  if (!classes) return <Skeleton height={LOADING_HEIGHT} />;
  const ordered = classes.toSorted((a, b) => Number(b.id === classId) - Number(a.id === classId));
  return (
    // The height cuts a row in half, so a longer list is seen to scroll.
    <div className="max-h-44 shrink-0 overflow-y-auto">
      <CheckboxList label={t("classes")} value={value} onChange={onChange} isRequired>
        {ordered.map(({ id, name, students }) => (
          <CheckboxListItem
            key={id}
            value={id}
            label={name}
            description={t("students", { count: students })}
          />
        ))}
      </CheckboxList>
    </div>
  );
}
