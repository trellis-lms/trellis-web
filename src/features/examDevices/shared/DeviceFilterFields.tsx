"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  DEVICE_EVENT_KINDS,
  DEVICE_QUERY,
  DEVICE_SEARCH_DEBOUNCE_MS,
  DEVICE_VIEWS,
  type DeviceQueryName,
} from "@/entities/examDevices/examDevices.constants";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import type { useDeviceFilters } from "./useDeviceFilters";

const ALL_KINDS = "all";

type ISODate = Parameters<NonNullable<Parameters<typeof DateInput>[0]["onChange"]>>[0];
type FilterState = ReturnType<typeof useDeviceFilters>;

/** A text filter: the box follows each keystroke, the address waits for a pause. */
function SearchField({
  label,
  name,
  value,
  isLabelHidden,
  write,
}: {
  label: string;
  name: DeviceQueryName;
  value: string | undefined;
  isLabelHidden: boolean;
  write: FilterState["write"];
}) {
  const [text, setText] = useState(value ?? "");
  const [applied, setApplied] = useState(value);
  // Cleared or restored from outside: the box follows the address.
  if (value !== applied) {
    setApplied(value);
    if ((value ?? "") !== text.trim()) setText(value ?? "");
  }
  const apply = useDebouncedCallback(
    (next: string) => write({ [name]: next.trim() || undefined }),
    DEVICE_SEARCH_DEBOUNCE_MS,
  );
  return (
    <div className="w-full min-w-0 sm:w-52">
      <TextInput
        label={label}
        isLabelHidden={isLabelHidden}
        placeholder={label}
        size="sm"
        width="100%"
        value={text}
        onChange={(next) => {
          setText(next);
          apply(next);
        }}
      />
    </div>
  );
}

/** In a row from `sm` up, stacked with visible labels in the phone dialog. */
export function DeviceFilterFields({
  state,
  hasRoundSearch,
  isLabelHidden = false,
}: {
  state: FilterState;
  hasRoundSearch: boolean;
  isLabelHidden?: boolean;
}) {
  const t = useTranslations("examRounds.devices");
  const { view, filters, write } = state;
  const dates = [
    { label: t("from"), name: DEVICE_QUERY.FROM, value: filters.from, min: undefined, max: filters.to },
    { label: t("to"), name: DEVICE_QUERY.TO, value: filters.to, min: filters.from, max: undefined },
  ];
  return (
    <>
      <SearchField
        label={t("person")}
        name={DEVICE_QUERY.PERSON}
        value={filters.person}
        isLabelHidden={isLabelHidden}
        write={write}
      />
      {hasRoundSearch ? (
        <SearchField
          label={t("round")}
          name={DEVICE_QUERY.ROUND}
          value={filters.round}
          isLabelHidden={isLabelHidden}
          write={write}
        />
      ) : null}
      {view === DEVICE_VIEWS.EVENTS ? (
        <>
          <Selector
            label={t("kind")}
            isLabelHidden={isLabelHidden}
            size="sm"
            value={filters.kind ?? ALL_KINDS}
            options={[
              { value: ALL_KINDS, label: t("allKinds") },
              ...Object.values(DEVICE_EVENT_KINDS).map((value) => ({ value, label: t(`kinds.${value}`) })),
            ]}
            onChange={(next) => write({ [DEVICE_QUERY.KIND]: next === ALL_KINDS ? undefined : next })}
          />
          {dates.map(({ label, name, value, min, max }) => (
            <div key={name} className="w-full sm:w-44">
              <DateInput
                label={label}
                isLabelHidden={isLabelHidden}
                size="sm"
                hasClear
                placeholder={label}
                value={value as ISODate}
                min={min as ISODate}
                max={max as ISODate}
                onChange={(next) => write({ [name]: next })}
              />
            </div>
          ))}
        </>
      ) : null}
    </>
  );
}
