"use client";
import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useClasses, useClassMembers } from "@/entities/classes/classes.queries";
import { ROUND_AUDIENCES } from "@/entities/examRounds/examRounds.constants";
import type { RoundForm } from "@/entities/examRounds/examRounds.form";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { X } from "@/ui/icons/lucide";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

const AUDIENCE_LABELS = {
  [ROUND_AUDIENCES.CLASSES]: "wholeClasses",
  [ROUND_AUDIENCES.STUDENTS]: "chosenStudents",
  [ROUND_AUDIENCES.LINK]: "linkOnly",
} as const;
const SIDE_BY_SIDE = "horizontal" as const;
const toggled = (values: string[], value: string, isOn: boolean) =>
  isOn ? [...new Set([...values, value])] : values.filter((item) => item !== value);

export type AudienceProps = {
  form: RoundForm;
  onChange: (next: Partial<RoundForm>) => void;
  isDisabled: boolean;
  error?: string | undefined;
  /** Classes the round already has, so an archived one still shows by name. */
  knownClasses?: readonly { id: string; name: string }[];
  /** Names of students already chosen. */
  knownStudents?: ReadonlyMap<string, string>;
};

/** Whole classes of this teacher, students picked one by one from them, or only who has the link. */
export function RoundAudienceFields({
  form,
  onChange,
  isDisabled,
  error,
  knownClasses = [],
  knownStudents,
}: AudienceProps) {
  const t = useTranslations("examRounds.form"),
    tCommon = useTranslations("examRounds.common");
  const classes = useClasses({ archived: false });
  const isClassesOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  const tClosed = useTranslations("shell.closed");
  useAllPages(classes);
  const loaded = classes.data?.pages.flatMap((page) => page.items) ?? [];
  const options = [
    ...loaded,
    ...knownClasses.filter((known) => !loaded.some((item) => item.id === known.id)),
  ];

  const isWithoutClasses = classes.isSuccess && !options.length;
  if (isDisabled) {
    const names =
      form.audience === ROUND_AUDIENCES.CLASSES
        ? options.filter((item) => form.classIds.includes(item.id)).map((item) => item.name)
        : form.audience === ROUND_AUDIENCES.STUDENTS
          ? form.studentIds.map((id) => knownStudents?.get(id) || tCommon("someone"))
          : [];
    return (
      <dl className="min-w-0 space-y-1 text-sm">
        <dt className="text-xs text-fg-muted">{t("audience")}</dt>
        <dd className="font-medium">{t(AUDIENCE_LABELS[form.audience])}</dd>
        {names.length ? <dd className="break-words">{names.join(", ")}</dd> : null}
      </dl>
    );
  }
  return (
    <div className="space-y-4">
      <RadioList
        label={t("audience")}
        value={form.audience}
        orientation={SIDE_BY_SIDE}
        onChange={(value) => {
          const audience = Object.values(ROUND_AUDIENCES).find((item) => item === value);
          if (audience) onChange({ audience });
        }}
      >
        <RadioListItem value={ROUND_AUDIENCES.CLASSES} label={t(AUDIENCE_LABELS.CLASSES)} />
        <RadioListItem value={ROUND_AUDIENCES.STUDENTS} label={t(AUDIENCE_LABELS.STUDENTS)} />
        <RadioListItem value={ROUND_AUDIENCES.LINK} label={t(AUDIENCE_LABELS.LINK)} />
      </RadioList>
      {form.audience === ROUND_AUDIENCES.LINK ? (
        <p className="text-sm text-fg-muted">{t("linkOnlyNote")}</p>
      ) : !isClassesOpen ? (
        <p className="text-sm text-fg-muted">{tClosed(AREA_SWITCHES.CLASSES)}</p>
      ) : classes.isPending ? (
        <Skeleton height={96} />
      ) : isWithoutClasses ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-fg-muted">{t("noClasses")}</p>
          <Button variant="secondary" size="sm" label={t("createClass")} href={STUDIO_ROUTES.studioCohorts} />
        </div>
      ) : form.audience === ROUND_AUDIENCES.CLASSES ? (
        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 text-sm font-medium">{t("classes")}</legend>
          {options.map((item) => (
            <CheckboxInput
              key={item.id}
              label={item.name}
              value={form.classIds.includes(item.id)}
              onChange={(isOn) => onChange({ classIds: toggled(form.classIds, item.id, isOn) })}
            />
          ))}
        </fieldset>
      ) : (
        <StudentPicker
          classes={loaded}
          studentIds={form.studentIds}
          knownStudents={knownStudents}
          onChange={(studentIds) => onChange({ studentIds })}
        />
      )}
      {classes.isError ? (
        <Button
          variant="secondary"
          size="sm"
          label={tCommon("retry")}
          onClick={() => void classes.refetch()}
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function StudentPicker({
  classes,
  studentIds,
  knownStudents,
  onChange,
}: {
  classes: readonly { id: string; name: string }[];
  studentIds: string[];
  knownStudents: ReadonlyMap<string, string> | undefined;
  onChange: (ids: string[]) => void;
}) {
  const t = useTranslations("examRounds.form"),
    tCommon = useTranslations("examRounds.common");
  const [classId, setClassId] = useState("");
  const [picked, setPicked] = useState<ReadonlyMap<string, string>>(new Map());
  const nameOf = (id: string) => picked.get(id) || knownStudents?.get(id) || tCommon("someone");

  function toggle(id: string, name: string, isOn: boolean) {
    setPicked(new Map([...picked, [id, name]]));
    onChange(toggled(studentIds, id, isOn));
  }

  return (
    <div className="space-y-3">
      <Selector
        label={t("pickFrom")}
        placeholder={t("pickClass")}
        value={classId}
        onChange={setClassId}
        options={classes.map((item) => ({ value: item.id, label: item.name }))}
      />
      {classId ? <Members classId={classId} studentIds={studentIds} onToggle={toggle} /> : null}
      {studentIds.length ? (
        <div className="space-y-2">
          <p className="text-sm text-fg-muted">{t("selected", { count: studentIds.length })}</p>
          <ul className="flex flex-wrap gap-2">
            {studentIds.map((id) => (
              <li key={id} className="max-w-full">
                <Button
                  variant="secondary"
                  size="sm"
                  label={t("removeStudent", { name: nameOf(id) })}
                  endContent={<Icon icon={X} size="xsm" />}
                  onClick={() => onChange(studentIds.filter((item) => item !== id))}
                >
                  {nameOf(id)}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Members({
  classId,
  studentIds,
  onToggle,
}: {
  classId: string;
  studentIds: string[];
  onToggle: (id: string, name: string, isOn: boolean) => void;
}) {
  const t = useTranslations("examRounds.form"),
    tCommon = useTranslations("examRounds.common");
  const members = useClassMembers(classId, false);
  const pager = useCursorPages(members, classId);
  const rows = pager.items ?? [];
  if (members.isPending) return <Skeleton height={96} />;
  if (members.isError)
    return (
      <Button variant="secondary" size="sm" label={tCommon("retry")} onClick={() => void members.refetch()} />
    );
  if (!rows.length) return <p className="text-sm text-fg-muted">{t("noMembers")}</p>;
  return (
    <div className="max-h-64 space-y-2 overflow-y-auto rounded-card border border-border p-3">
      {rows.map((member) => (
        <CheckboxInput
          key={member.studentId}
          label={member.name || tCommon("someone")}
          value={studentIds.includes(member.studentId)}
          onChange={(isOn) => onToggle(member.studentId, member.name, isOn)}
        />
      ))}
      <CursorPager pager={pager} />
    </div>
  );
}
