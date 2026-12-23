"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { QUESTION_PAGE_SIZE } from "@/entities/questionBank/questionBank.constants";
import { QUESTION_TYPES, toPayload } from "@/entities/questionBank/questionBank.mappers";
import { useBanks, useQuestions } from "@/entities/questionBank/questionBank.queries";
import type { QuestionType, QuestionView } from "@/entities/questionBank/questionBank.types";
import { useBankName } from "@/entities/questionBank/useBankName";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { Search } from "@/ui/icons/lucide";
import { PickRow } from "./PickRow";

const ALL = "all";
const GROUP: QuestionType = "TRUE_FALSE_GROUP";
const DIALOG_WIDTH = 720;
const SEARCH_DELAY_MS = 300;

/** Picks questions from every bank; the search and filters run on the server, a page at a time. */
export function LiveExamBankDialog({
  usedPrompts,
  defaultBankId,
  onInsert,
  onClose,
}: {
  usedPrompts: ReadonlySet<string>;
  defaultBankId?: string;
  /** In the order they were picked. */
  onInsert: (questions: QuestionView[]) => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder"),
    tKinds = useTranslations("instructor.questions"),
    tLive = useTranslations("instructor.live");
  const locale = useLocale();
  const bankName = useBankName();
  const banks = useBanks();
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const apply = useDebouncedCallback(setSearch, SEARCH_DELAY_MS);
  const [bankId, setBankId] = useState(defaultBankId ?? "");
  const [type, setType] = useState<string>(ALL);
  const [picked, setPicked] = useState<ReadonlyMap<string, QuestionView>>(new Map());
  const types = [
    ...Object.values(QUESTION_KINDS).map((kind) => ({
      value: QUESTION_TYPES[kind] as string,
      label: tKinds(`kinds.${kind}`),
    })),
    { value: GROUP as string, label: tLive("statementGroup") },
  ];
  const questionType = [...Object.values(QUESTION_TYPES), GROUP].find((value) => value === type);
  const questions = useQuestions({
    first: QUESTION_PAGE_SIZE,
    bankId: bankId || undefined,
    q: search || undefined,
    type: questionType,
  });
  const items = questions.data?.pages.flatMap((page) => page.items.map((item) => item.question)) ?? [];
  const names = new Map(banks.data?.map((bank) => [bank.id, bankName(bank)]));
  const labelOf = (view: QuestionView) => {
    const payload = toPayload(view);
    return payload.statementGroup ? tLive("statementGroup") : tKinds(`kinds.${payload.kind}`);
  };

  function toggle(view: QuestionView) {
    const next = new Map(picked);
    if (!next.delete(view.id)) next.set(view.id, view);
    setPicked(next);
  }

  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("bankDialog.title")} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-4 p-5" lang={locale}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
          <TextInput
            type="search"
            label={t("bankDialog.search")}
            isLabelHidden
            placeholder={t("bankDialog.search")}
            startIcon={Search}
            value={typed}
            onChange={(value) => {
              setTyped(value);
              apply(value);
            }}
          />
          <Selector
            label={t("bankDialog.bank")}
            isLabelHidden
            value={bankId}
            onChange={setBankId}
            options={[
              { value: "", label: t("bankDialog.allBanks") },
              ...[...names].map(([value, label]) => ({ value, label })),
            ]}
          />
          <Selector
            label={t("bankDialog.type")}
            isLabelHidden
            value={type}
            onChange={setType}
            options={[{ value: ALL, label: t("bankDialog.allTypes") }, ...types]}
          />
        </div>
        {items.length ? (
          <ul className="flex flex-col gap-2">
            {items.map((view) => (
              <li key={view.id}>
                <PickRow
                  text={view.prompt}
                  meta={[labelOf(view), names.get(view.bankId), view.topic].filter(Boolean).join(" · ")}
                  isPicked={picked.has(view.id)}
                  isUsed={usedPrompts.has(view.prompt)}
                  onToggle={() => toggle(view)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-fg-muted">
            {questions.isPending ? tLive("loading") : t("bankDialog.empty")}
          </p>
        )}
        {questions.hasNextPage ? (
          <Button
            variant="secondary"
            size="sm"
            label={tLive("loadMore")}
            isLoading={questions.isFetchingNextPage}
            onClick={() => void questions.fetchNextPage()}
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-sm text-fg-muted">{t("bankDialog.selected", { count: picked.size })}</span>
          <span className="flex gap-2">
            <Button variant="secondary" label={t("cancel")} onClick={onClose} />
            <Button
              variant="primary"
              label={t("bankDialog.insert")}
              isDisabled={!picked.size}
              onClick={() => onInsert([...picked.values()])}
            />
          </span>
        </div>
      </div>
    </Dialog>
  );
}
