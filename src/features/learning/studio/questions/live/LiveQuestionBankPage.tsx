"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { QUESTION_PAGE_SIZE } from "@/entities/questionBank/questionBank.constants";
import { toDifficultyCode, toPayload, QUESTION_TYPES } from "@/entities/questionBank/questionBank.mappers";
import { useBanks, useQuestions } from "@/entities/questionBank/questionBank.queries";
import type { QuestionType } from "@/entities/questionBank/questionBank.types";
import { QUESTION_DIFFICULTIES, QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { FileText, Plus, Search } from "@/ui/icons/lucide";
import { LiveBankManager } from "./LiveBankManager";
import { useBankName } from "@/entities/questionBank/useBankName";
import { MathText } from "@/features/learning/shared/math/MathText";

const ALL = "all";
const GROUP: QuestionType = "TRUE_FALSE_GROUP";
const SEARCH_DELAY_MS = 300;

/** The question bank over the server: every filter is applied there and the list is paged. */
export function LiveQuestionBankPage() {
  const t = useTranslations("instructor.questions"),
    tBank = useTranslations("teaching.banks"),
    tLive = useTranslations("instructor.live"),
    tLearning = useTranslations("learning"),
    tRoot = useTranslations();
  const [bankId, setBankId] = useState("");
  const [typed, setTyped] = useState({ q: "", subject: "", topic: "" });
  const [applied, setApplied] = useState(typed);
  const [kind, setKind] = useState(ALL);
  const [difficulty, setDifficulty] = useState(ALL);
  const apply = useDebouncedCallback(setApplied, SEARCH_DELAY_MS);
  const type = (next: typeof typed) => {
    setTyped(next);
    apply(next);
  };
  const banks = useBanks();
  const nameOf = useBankName();
  // Kept in the order they were ticked: that is the order they take in the exam.
  const [picked, setPicked] = useState<string[]>([]);
  const questionType =
    kind === GROUP
      ? GROUP
      : Object.values(QUESTION_KINDS).flatMap((value) => (value === kind ? [QUESTION_TYPES[value]] : []))[0];
  const difficultyValue = Object.values(QUESTION_DIFFICULTIES).find((value) => value === difficulty);
  const filtered = Boolean(
    bankId || applied.q || applied.subject || applied.topic || questionType || difficultyValue,
  );
  const questions = useQuestions({
    first: QUESTION_PAGE_SIZE,
    bankId: bankId || undefined,
    q: applied.q || undefined,
    subject: applied.subject || undefined,
    topic: applied.topic || undefined,
    type: questionType,
    difficulty: difficultyValue ? toDifficultyCode(difficultyValue) : undefined,
  });
  const items = questions.data?.pages.flatMap((page) => page.items) ?? [];
  const bankName = new Map(banks.data?.map((bank) => [bank.id, nameOf(bank)]));
  const failure = banks.error ?? questions.error;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-1 text-sm text-fg-muted">{t("description")}</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Icon icon={Plus} size="sm" />}
          label={tLive("createQuestion")}
          href={STUDIO_ROUTES.studioNewQuestion}
        />
      </header>
      <LiveBankManager banks={banks.data ?? []} selectedId={bankId} onSelect={setBankId} />
      <section className="min-w-0 rounded-card border border-border bg-surface p-4">
        <TextInput
          label={t("search")}
          value={typed.q}
          onChange={(q) => type({ ...typed, q })}
          startIcon={Search}
          type="search"
        />
        <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
          <Selector
            label={t("kind")}
            value={kind}
            onChange={setKind}
            options={[
              { value: ALL, label: t("allKinds") },
              ...Object.values(QUESTION_KINDS).map((value) => ({ value, label: t(`kinds.${value}`) })),
              { value: GROUP, label: tLive("statementGroup") },
            ]}
          />
          <Selector
            label={t("difficulty")}
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: ALL, label: tBank("allDifficulties") },
              ...Object.values(QUESTION_DIFFICULTIES).map((value) => ({
                value,
                label: t(`difficulties.${value}`),
              })),
            ]}
          />
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label={tBank("subjectFilter")}
          value={typed.subject}
          onChange={(subject) => type({ ...typed, subject })}
        />
        <TextInput
          label={tBank("topicFilter")}
          value={typed.topic}
          onChange={(topic) => type({ ...typed, topic })}
        />
      </div>
      {failure ? (
        <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {getApiErrorMessage(failure, tRoot)}
        </p>
      ) : null}
      {picked.length ? (
        <div className="sticky top-0 z-sticky flex flex-wrap items-center justify-between gap-3 rounded-card border border-brand bg-surface p-3">
          <span className="text-sm font-medium">{tLive("pickedCount", { count: picked.length })}</span>
          <span className="flex gap-2">
            <Button variant="ghost" size="sm" label={tLive("clearPicked")} onClick={() => setPicked([])} />
            <Button
              variant="primary"
              size="sm"
              label={tLive("examFromPicked")}
              href={STUDIO_ROUTES.studioExamFromQuestions(picked)}
            />
          </span>
        </div>
      ) : null}
      <p role="status" className="text-xs text-fg-muted">
        {tLive("shown", { count: items.length })}
      </p>
      {questions.isSuccess && !items.length ? (
        <EmptyState
          icon={<Icon icon={FileText} size="lg" />}
          title={filtered ? t("noMatches") : tBank("emptyQuestions")}
          description={filtered ? tLive("noMatchesNote") : tBank("emptyQuestionsNote")}
        />
      ) : (
        <ul className="grid min-w-0 gap-3 xl:grid-cols-2">
          {items.map(({ question, usedInExam }) => {
            const payload = toPayload(question);
            return (
              <li
                key={question.id}
                className="flex min-w-0 flex-col rounded-card border border-border bg-surface p-4"
              >
                <p className="text-xs text-fg-muted">{bankName.get(question.bankId)}</p>
                <h2 className="mt-2 text-base font-semibold break-words">
                  <MathText text={question.prompt} />
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge
                    label={payload.statementGroup ? tLive("statementGroup") : t(`kinds.${payload.kind}`)}
                  />
                  <Badge label={t(`difficulties.${payload.difficulty}`)} />
                  {usedInExam ? <Badge variant="info" label={tLive("usedInExam")} /> : null}
                  {payload.language ? <Badge label={tLearning(`languages.${payload.language}`)} /> : null}
                  {payload.subject ? <Badge label={payload.subject} /> : null}
                </div>
                <p className="mt-3 text-xs text-fg-muted">
                  {tLive("revision", { number: question.revision ?? 1 })}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    label={t("open")}
                    href={STUDIO_ROUTES.studioQuestion(question.id)}
                  />
                  <CheckboxInput
                    size="sm"
                    label={tLive("pickForExam")}
                    value={picked.includes(question.id)}
                    onChange={(on) =>
                      setPicked((current) =>
                        on ? [...current, question.id] : current.filter((id) => id !== question.id),
                      )
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {questions.hasNextPage ? (
        <div>
          <Button
            variant="secondary"
            size="sm"
            label={tLive("loadMore")}
            isLoading={questions.isFetchingNextPage}
            onClick={() => void questions.fetchNextPage()}
          />
        </div>
      ) : null}
    </div>
  );
}
