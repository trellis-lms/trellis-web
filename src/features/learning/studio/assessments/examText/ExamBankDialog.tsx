"use client";

import { MathText } from "@/features/learning/shared/math/MathText";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EXAM_QUESTION_TYPES as Q } from "@/entities/learning/examText/examText.constants";
import type { ExamBankEntry } from "@/entities/learning/examText/examText.types";
import { Check, Search } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const ALL = "all";
const DIALOG_WIDTH = 720;

export function ExamBankDialog({
  all,
  usedPrompts,
  defaultBankId,
  onInsert,
  onClose,
}: {
  /** The teacher's own bank questions. */
  all: readonly ExamBankEntry[];
  usedPrompts: ReadonlySet<string>;
  /** The bank the exam is filed in: the list opens on it when it has questions. */
  defaultBankId?: string;
  onInsert: (entries: ExamBankEntry[]) => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder");
  const [search, setSearch] = useState("");
  const [type, setType] = useState<string>(ALL);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [bankId, setBankId] = useState<string>(
    all.some((entry) => entry.bankId === defaultBankId) ? (defaultBankId ?? ALL) : ALL,
  );
  const banks = [...new Map(all.map((entry) => [entry.bankId, entry.bank]))];
  const needle = search.trim().toLowerCase();
  const entries = all.filter(
    (entry) =>
      (bankId === ALL || entry.bankId === bankId) &&
      (type === ALL || entry.question.type === type) &&
      (!needle || `${entry.question.prompt} ${entry.topic} ${entry.bank}`.toLowerCase().includes(needle)),
  );
  const toggle = (id: string) => {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  };

  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("bankDialog.title")} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-4 p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
          <TextInput
            type="search"
            label={t("bankDialog.search")}
            isLabelHidden
            placeholder={t("bankDialog.search")}
            startIcon={Search}
            value={search}
            onChange={setSearch}
          />
          <Selector
            label={t("bankDialog.bank")}
            isLabelHidden
            value={bankId}
            onChange={setBankId}
            options={[
              { value: ALL, label: t("bankDialog.allBanks") },
              ...banks.map(([value, label]) => ({ value, label })),
            ]}
          />
          <Selector
            label={t("bankDialog.type")}
            isLabelHidden
            value={type}
            onChange={setType}
            options={[
              { value: ALL, label: t("bankDialog.allTypes") },
              ...Object.values(Q).map((value) => ({ value, label: t(`types.${value}`) })),
            ]}
          />
        </div>
        {entries.length ? (
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => {
              const isPicked = picked.has(entry.id);
              const isUsed = usedPrompts.has(entry.question.prompt);
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={isPicked}
                    disabled={isUsed}
                    onClick={() => toggle(entry.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-control border px-3 py-3 text-left transition-colors duration-fast",
                      isPicked ? "border-brand bg-surface-hover" : "border-border hover:bg-surface-hover",
                      isUsed && "cursor-not-allowed opacity-60",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-control border",
                        isPicked || isUsed ? "border-brand bg-brand text-on-brand" : "border-border-strong",
                      )}
                    >
                      {isPicked || isUsed ? <Icon icon={Check} size="sm" /> : null}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-sm break-words text-fg">
                        <MathText text={entry.question.prompt} />
                      </span>
                      <span className="text-xs text-fg-muted">
                        {entry.question.type ? t(`types.${entry.question.type}`) : null}
                        {` · ${[entry.bank, entry.topic].filter(Boolean).join(" · ")}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 py-8">
            <p className="text-center text-sm text-fg-muted">
              {t(all.length ? "bankDialog.empty" : "bankDialog.none")}
            </p>
            {all.length ? (
              <Button
                variant="secondary"
                size="sm"
                label={t("bankDialog.showAll")}
                onClick={() => {
                  setSearch("");
                  setType(ALL);
                  setBankId(ALL);
                }}
              />
            ) : null}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-sm text-fg-muted">{t("bankDialog.selected", { count: picked.size })}</span>
          <span className="flex gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={onClose} />
            <Button
              variant="primary"
              label={t("bankDialog.insert")}
              isDisabled={!picked.size}
              onClick={() => onInsert(all.filter((entry) => picked.has(entry.id)))}
            />
          </span>
        </div>
      </div>
    </Dialog>
  );
}
