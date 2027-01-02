"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  MISTAKE_ANSWER_KINDS,
  MISTAKE_QUESTION_KINDS,
} from "@/entities/learning/mistakes/mistakes.constants";
import type { MistakeAnswer, QuestionMistake } from "@/entities/learning/mistakes/mistakes.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { RightAnswer } from "../AnswerText";
import { PracticeCard } from "./PracticeCard";
import { QuestionOptions } from "./QuestionOptions";
import type { QuestionReply } from "./useMistakePractice";

const K = MISTAKE_QUESTION_KINDS;

type Props = {
  entry: QuestionMistake;
  isLast: boolean;
  /** Stores the answer and gives the verdict; null when it was not stored, and the question stays open. */
  onAnswer: (reply: QuestionReply) => Promise<boolean | null>;
  onNext: () => void;
};

/** A question of a paper or an own set, asked again. The first answer counts; the key and why follow at once. */
export function QuestionBoard({ entry, isLast, onAnswer, onNext }: Props) {
  const t = useTranslations("mistakes.practice"),
    tKinds = useTranslations("mistakes.kinds"),
    tRow = useTranslations("mistakes.row");
  const { question } = entry;
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [judged, setJudged] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [typed, setTyped] = useState("");
  const [isRevealed, setRevealed] = useState(false);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [isSending, setSending] = useState(false);
  const isAnswered = verdict !== null;
  const isEssay = question.kind === K.ESSAY;
  const isTyped = question.kind === K.FILL_BLANK;
  const canCheck =
    question.kind === K.STATEMENTS
      ? judged.size === question.options.length
      : isTyped
        ? typed.trim().length > 0
        : picked.length > 0;

  async function settle(reply: QuestionReply) {
    if (isSending) return;
    setSending(true);
    const result = await onAnswer(reply);
    setSending(false);
    if (result !== null) setVerdict(result);
  }

  function check() {
    if (!canCheck || isAnswered || isSending) return;
    const answer: MistakeAnswer = isTyped
      ? { kind: MISTAKE_ANSWER_KINDS.TEXT, text: typed.trim() }
      : {
          kind: MISTAKE_ANSWER_KINDS.OPTIONS,
          optionIds:
            question.kind === K.STATEMENTS
              ? [...judged].filter(([, isTrue]) => isTrue).map(([id]) => id)
              : picked,
        };
    void settle({ answer });
  }

  function pick(id: string) {
    if (question.kind !== K.MULTIPLE) return setPicked([id]);
    setPicked(picked.includes(id) ? picked.filter((item) => item !== id) : [...picked, id]);
  }

  const nextButton = (
    <Button key="next" variant="primary" label={t(isLast ? "finish" : "next")} onClick={onNext} />
  );
  const actions = isAnswered ? (
    nextButton
  ) : isEssay ? (
    isRevealed ? (
      <>
        <Button
          variant="secondary"
          label={t("notYet")}
          isDisabled={isSending}
          onClick={() => void settle({ answer: null, isRight: false })}
        />
        <Button
          variant="primary"
          label={t("gotIt")}
          isDisabled={isSending}
          onClick={() => void settle({ answer: null, isRight: true })}
        />
      </>
    ) : (
      <Button variant="primary" label={tRow("showAnswer")} onClick={() => setRevealed(true)} />
    )
  ) : (
    <>
      <Button
        variant="ghost"
        label={t("giveUp")}
        isDisabled={isSending}
        onClick={() => void settle({ answer: null, isRight: false })}
      />
      <Button
        variant="primary"
        label={t("check")}
        isDisabled={!canCheck}
        isLoading={isSending}
        onClick={check}
      />
    </>
  );

  return (
    <PracticeCard entry={entry} actions={actions}>
      <div className="min-w-0">
        <p className="text-xs text-fg-muted">
          {question.kind === K.MULTIPLE ? t("pickAll") : tKinds(question.kind)}
        </p>
        <h2 className="mt-1 text-lg leading-snug font-semibold break-words whitespace-pre-wrap">
          <MathText text={question.prompt} />
        </h2>
      </div>
      {isEssay ? null : isTyped ? (
        <TextInput
          label={t("typeAnswer")}
          value={typed}
          onChange={setTyped}
          onEnter={check}
          isReadOnly={isAnswered}
          autoComplete="off"
          hasSpellCheck={false}
        />
      ) : (
        <QuestionOptions
          question={question}
          picked={picked}
          judged={judged}
          isAnswered={isAnswered}
          onPick={pick}
          onJudge={(id, isTrue) => setJudged(new Map(judged).set(id, isTrue))}
        />
      )}
      {isAnswered || isRevealed ? (
        <div
          role="status"
          className="flex min-w-0 flex-col gap-2 rounded-control bg-surface-sunken p-4 text-sm motion-safe:animate-fade-in"
        >
          {isAnswered ? (
            <span className="flex flex-wrap items-center gap-2">
              <Badge variant={verdict ? "success" : "error"} label={t(verdict ? "right" : "wrong")} />
              <span>{t(verdict ? "rightNote" : "wrongNote")}</span>
            </span>
          ) : null}
          {isTyped && !verdict ? (
            <p className="break-words">
              <span className="text-fg-muted">{tRow("rightAnswer")} </span>
              <span className="font-medium">
                <RightAnswer question={question} />
              </span>
            </p>
          ) : null}
          {question.explanation ? (
            <p className="break-words whitespace-pre-wrap text-fg-muted">
              <MathText text={question.explanation} />
            </p>
          ) : isEssay ? (
            <p className="text-fg-muted">{tRow("noExplanation")}</p>
          ) : null}
        </div>
      ) : null}
    </PracticeCard>
  );
}
