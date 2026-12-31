"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { ATTEMPT_QUESTION_TYPES as T } from "@/entities/examAttempts/examAttempts.constants";
import { markOf, RESULT_MARKS, wasAnswered } from "@/entities/examAttempts/examAttempts.result";
import type { ResultQuestion } from "@/entities/examAttempts/examAttempts.types";
import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import { MathText } from "@/features/learning/shared/math/MathText";
import { ResultChoices } from "./ResultChoices";

const LETTER_A = 97;
const statementLetter = (index: number) => String.fromCharCode(LETTER_A + index);
const [TRUE_ID, FALSE_ID] = BOOLEAN_OPTIONS.map((option) => option.id);
const booleanId = (value: boolean) => (value ? TRUE_ID : FALSE_ID) ?? "";

type AnswerProps = { question: ResultQuestion; isForTeacher: boolean };
type Entry = { id?: string; text?: string };
const textOf = (entries: readonly Entry[] | undefined, id: string | undefined) =>
  entries?.find((entry) => entry.id === id)?.text ?? "";
const toChoices = (entries: readonly Entry[] | undefined) =>
  (entries ?? []).map((entry) => ({ id: entry.id ?? "", text: entry.text ?? "" }));

/**
 * What the student answered next to the key, for each question type. Either may be missing: the
 * server leaves out what the round does not open.
 */
export function ResultAnswer({
  question,
  isForTeacher = false,
}: {
  question: ResultQuestion;
  /** The labels speak about the student instead of to them. */
  isForTeacher?: boolean;
}) {
  const t = useTranslations("learnerRounds.result");
  return (
    <div className="min-w-0 space-y-3">
      <Answer question={question} isForTeacher={isForTeacher} />
      {/* Where the question's mark already says it was left blank, say it once. */}
      {wasAnswered(question) === false && markOf(question) !== RESULT_MARKS.UNANSWERED ? (
        <p className="text-sm text-fg-muted">{t(isForTeacher ? "leftBlank" : "notAnswered")}</p>
      ) : null}
    </div>
  );
}

function Answer({ question, isForTeacher }: AnswerProps) {
  const t = useTranslations("learnerRounds.result"),
    tExam = useTranslations("learnerRounds.exam");
  const { type, content, response, answerKey: key } = question;
  switch (type) {
    case T.SINGLE_CHOICE:
    case T.MULTIPLE_CHOICE:
      return (
        <ResultChoices
          isForTeacher={isForTeacher}
          choices={toChoices(content.options)}
          chosenIds={response?.optionIds ?? []}
          keyIds={key?.correctOptionIds}
        />
      );
    case T.TRUE_FALSE:
      return (
        <ResultChoices
          isForTeacher={isForTeacher}
          choices={[
            { id: booleanId(true), text: tExam("true") },
            { id: booleanId(false), text: tExam("false") },
          ]}
          chosenIds={typeof response?.value === "boolean" ? [booleanId(response.value)] : []}
          keyIds={typeof key?.correct === "boolean" ? [booleanId(key.correct)] : undefined}
        />
      );
    case T.TRUE_FALSE_GROUP:
      return <Statements question={question} isForTeacher={isForTeacher} />;
    case T.SHORT_ANSWER:
    case T.ESSAY:
      return (
        <div className="min-w-0 space-y-2">
          {response?.text?.trim() ? (
            <Block label={t(isForTeacher ? "theirText" : "yourText")}>
              <MathText text={response.text} />
            </Block>
          ) : null}
          {key?.acceptedAnswers?.length ? (
            <Block label={t("acceptedAnswers")} isKey>
              <MathText text={key.acceptedAnswers.join(" / ")} />
            </Block>
          ) : null}
        </div>
      );
    case T.PAIR:
      return <Pairs question={question} isForTeacher={isForTeacher} />;
    case T.ORDERING:
      return (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {response?.orderedIds?.length ? (
            <Order
              label={t(isForTeacher ? "theirOrder" : "yourOrder")}
              ids={response.orderedIds}
              items={content.items}
            />
          ) : null}
          {key?.order?.length ? (
            <Order label={t("correctOrder")} ids={key.order} items={content.items} isKey />
          ) : null}
        </div>
      );
  }
}

/** One boxed answer; the key wears the same green edge as the right choice of a lettered question. */
function Block({ label, isKey, children }: { label: string; isKey?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 rounded-control border p-3 ${isKey ? "border-success" : "border-border"}`}>
      <p className="text-xs text-fg-muted">{label}</p>
      <div className="mt-1 text-sm break-words whitespace-pre-wrap">{children}</div>
    </div>
  );
}

function Order({
  label,
  ids,
  items,
  isKey,
}: {
  label: string;
  ids: readonly string[];
  items: readonly Entry[] | undefined;
  isKey?: boolean;
}) {
  return (
    <Block label={label} isKey={isKey ?? false}>
      <ol className="list-decimal space-y-1 pl-5">
        {ids.map((id) => (
          <li key={id}>
            <MathText text={textOf(items, id)} />
          </li>
        ))}
      </ol>
    </Block>
  );
}

function Statements({ question, isForTeacher }: AnswerProps) {
  const t = useTranslations("learnerRounds.result"),
    tExam = useTranslations("learnerRounds.exam");
  const word = (value: boolean) => tExam(value ? "true" : "false");
  return (
    <ol className="divide-y divide-border rounded-control border border-border">
      {(question.content.statements ?? []).map((statement, index) => {
        const chosen = question.response?.statementAnswers?.find(
          (answer) => answer.statementId === statement.id,
        )?.value;
        const correct = question.answerKey?.statementAnswers?.find(
          (answer) => answer.statementId === statement.id,
        )?.statementIsTrue;
        return (
          <li key={statement.id} className="flex min-w-0 items-start gap-3 px-3 py-2.5 text-sm">
            <span className="font-semibold">{statementLetter(index)}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="break-words whitespace-pre-wrap">
                <MathText text={statement.text ?? ""} />
              </span>
              <span className="flex flex-wrap gap-1">
                {question.response ? (
                  <Badge
                    variant={
                      chosen === undefined
                        ? "neutral"
                        : correct === undefined
                          ? "info"
                          : chosen === correct
                            ? "success"
                            : "error"
                    }
                    label={
                      chosen === undefined
                        ? t("statementSkipped")
                        : t(isForTeacher ? "theirStatement" : "statementChosen", { answer: word(chosen) })
                    }
                  />
                ) : null}
                {correct !== undefined && chosen !== correct ? (
                  <Badge variant="success" label={t("statementKey", { answer: word(correct) })} />
                ) : null}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Pairs({ question, isForTeacher }: AnswerProps) {
  const t = useTranslations("learnerRounds.result");
  const { content, response, answerKey: key } = question;
  return (
    <ol className="divide-y divide-border rounded-control border border-border">
      {(content.leftEntries ?? []).map((left) => {
        const chosen = response?.pairs?.find((pair) => pair.leftId === left.id)?.rightId;
        const correct = key?.pairs?.find((pair) => pair.leftId === left.id)?.rightId;
        return (
          <li key={left.id} className="grid min-w-0 gap-2 px-3 py-2.5 text-sm sm:grid-cols-2">
            <span className="font-medium break-words">
              <MathText text={left.text ?? ""} />
            </span>
            <span className="flex min-w-0 flex-col gap-1.5">
              {response ? (
                <Line
                  badge={
                    <Badge
                      variant={
                        !chosen
                          ? "neutral"
                          : correct === undefined
                            ? "info"
                            : chosen === correct
                              ? "success"
                              : "error"
                      }
                      label={chosen ? t(isForTeacher ? "theirChoice" : "yourChoice") : t("statementSkipped")}
                    />
                  }
                  text={chosen ? textOf(content.rightEntries, chosen) : ""}
                />
              ) : null}
              {correct !== undefined && chosen !== correct ? (
                <Line
                  badge={<Badge variant="success" label={t("correctChoice")} />}
                  text={textOf(content.rightEntries, correct)}
                />
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Line({ badge, text }: { badge: ReactNode; text: string }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2">
      {badge}
      {text ? (
        <span className="min-w-0 break-words">
          <MathText text={text} />
        </span>
      ) : null}
    </span>
  );
}
