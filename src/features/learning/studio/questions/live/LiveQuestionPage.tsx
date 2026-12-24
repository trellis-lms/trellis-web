"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { AUTHORING_QUESTION_KINDS } from "@/entities/instructor/questions/questionAuthoring.constants";
import type { QuestionFormValue } from "@/entities/instructor/questions/questionAuthoring.types";
import {
  choiceQuestionKind,
  questionPayloadOf,
} from "@/entities/instructor/questions/questionAuthoring.validation";
import { BOOLEAN_OPTIONS } from "@/entities/learning/assessment/question.constants";
import type { QuestionPayload } from "@/entities/learning/assessment/question.types";
import { COURSE_LANGUAGES } from "@/entities/learning/learning.constants";
import { QUESTION_DIFFICULTIES, QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import { blankOptions, toPayload, toQuestionRequest } from "@/entities/questionBank/questionBank.mappers";
import {
  useBanks,
  useCreateQuestion,
  useQuestion,
  useUpdateQuestion,
} from "@/entities/questionBank/questionBank.queries";
import type { QuestionView } from "@/entities/questionBank/questionBank.types";
import { ChoiceOptionsEditor } from "@/features/learning/shared/content/ChoiceOptionsEditor";
import { StructuredQuestionEditor } from "@/features/learning/shared/content/StructuredQuestionEditor";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { MEDIA_QUESTION_ERROR_MESSAGES } from "@/entities/media/media.constants";
import { QUESTION_BANK_ERROR_MESSAGES } from "@/entities/questionBank/questionBank.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { useBankName } from "@/entities/questionBank/useBankName";
import { UnsavedGuard } from "@/features/learning/shared/UnsavedGuard";
import { TrailName } from "@/shared/navigation/TrailName";
import { questionProblem } from "./questionProblem";
import { QuestionHistory } from "./QuestionHistory";

const GROUP = "statementGroup";

function formOf(payload: QuestionPayload): QuestionFormValue {
  return {
    ...payload,
    points: String(payload.points),
    acceptedAnswersText: payload.acceptedAnswers.join("\n"),
    nextOptionNumber: payload.options.length + 1,
  };
}

const EMPTY: QuestionPayload = {
  prompt: "",
  kind: QUESTION_KINDS.SINGLE_CHOICE,
  points: 1,
  difficulty: QUESTION_DIFFICULTIES.MEDIUM,
  subject: "",
  topic: "",
  options: blankOptions(),
  correctOptionId: "",
  acceptedAnswers: [],
  rationale: "",
};

export function LiveNewQuestionPage() {
  const t = useTranslations("instructor.questions"),
    tLive = useTranslations("instructor.live");
  return (
    <QuestionShell title={t("createTitle")}>
      <TrailName name={tLive("createQuestion")} />
      <QuestionEditor />
    </QuestionShell>
  );
}

export function LiveQuestionDetailPage({ questionId }: { questionId: string }) {
  const t = useTranslations("instructor.questions"),
    tRoot = useTranslations("instructor");
  const question = useQuestion(questionId);
  if (question.isError)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  return (
    <QuestionShell title={t("detailTitle")}>
      {question.data ? <QuestionEditor key={question.data.id} saved={question.data} /> : null}
      <QuestionHistory questionId={questionId} />
    </QuestionShell>
  );
}

function QuestionShell({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTranslations("instructor.questions");
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioQuestionBank} />
        <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      </header>
      <section className="min-w-0 rounded-card border border-border bg-surface p-4">{children}</section>
    </div>
  );
}

/** `saved` absent writes a new question; present, every save adds its next revision. */
function QuestionEditor({ saved }: { saved?: QuestionView }) {
  const t = useTranslations("instructor.questions"),
    tBank = useTranslations("teaching.banks"),
    tLive = useTranslations("instructor.live"),
    tLearning = useTranslations("learning"),
    tRoot = useTranslations();
  const router = useRouter();
  const banks = useBanks();
  const create = useCreateQuestion(),
    update = useUpdateQuestion();
  const [input, setInput] = useState<QuestionFormValue>(() => formOf(saved ? toPayload(saved) : EMPTY));
  // The revision this form was filled from; a save against an older one is refused by the server.
  const [revision, setRevision] = useState(saved?.revision ?? 0);
  const [bankId, setBankId] = useState(saved?.bankId ?? "");
  const [isDirty, setDirty] = useState(false);
  const bankName = useBankName();
  const feedback = useMutationFeedback({ success: tLive("questionSaved") });
  const [problem, setProblem] = useState<ReturnType<typeof questionProblem>>(null);
  const attempt = useAttemptKey(saved?.id ?? "new-question", "question");
  const pending = create.isPending || update.isPending;
  const failure = create.error ?? update.error;
  const open = banks.data?.filter((bank) => !bank.archived || bank.id === saved?.bankId) ?? [];
  const kind = input.statementGroup ? GROUP : input.kind;

  function change(value: Partial<QuestionFormValue>) {
    setInput((current) => ({ ...current, ...value }));
    setProblem(null);
    setDirty(true);
  }

  function changeKind(next: string) {
    if (next === GROUP) {
      change({ kind: QUESTION_KINDS.MULTI_CHOICE, statementGroup: true });
      return;
    }
    const found = AUTHORING_QUESTION_KINDS.find((item) => item === next);
    if (!found) return;
    change({
      kind: found,
      statementGroup: undefined,
      ...(found === QUESTION_KINDS.TRUE_FALSE
        ? { options: BOOLEAN_OPTIONS.map((item) => ({ ...item })), correctOptionId: "", correctOptionIds: [] }
        : input.kind === QUESTION_KINDS.TRUE_FALSE
          ? { options: blankOptions(), correctOptionId: "", correctOptionIds: [] }
          : {}),
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = { ...questionPayloadOf(input), statementGroup: input.statementGroup };
    const found = questionProblem(payload);
    setProblem(found);
    if (found) return;
    const question = toQuestionRequest(payload, bankId || undefined);
    if (saved) {
      update.mutate(
        { id: saved.id, revision, question },
        {
          onSuccess: (view) => {
            setRevision(view.revision ?? revision);
            feedback.onSuccess(view);
            setDirty(false);
          },
        },
      );
      return;
    }
    create.mutate(
      { question, key: attempt.current() },
      {
        onSuccess: (view) => {
          attempt.settle(true);
          feedback.onSuccess(view);
          router.push(STUDIO_ROUTES.studioQuestion(view.id));
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  }

  return (
    <form className="flex min-w-0 flex-col gap-4" onSubmit={submit} noValidate aria-busy={pending}>
      {saved ? <p className="text-xs text-fg-muted">{tLive("revision", { number: revision })}</p> : null}
      {open.length ? (
        <Selector
          label={tBank("bank")}
          value={bankId || (open.find((bank) => bank.isDefault)?.id ?? "")}
          options={[
            ...(open.some((bank) => bank.isDefault) ? [] : [{ value: "", label: tBank("defaultName") }]),
            ...open.map((bank) => ({ value: bank.id, label: bankName(bank) })),
          ]}
          onChange={setBankId}
        />
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label={tBank("subject")}
          value={input.subject ?? ""}
          onChange={(subject) => change({ subject })}
        />
        <TextInput label={tBank("topic")} value={input.topic ?? ""} onChange={(topic) => change({ topic })} />
      </div>
      <TextArea
        label={t("prompt")}
        value={input.prompt}
        onChange={(prompt) => change({ prompt })}
        rows={3}
        isRequired
        isDisabled={pending}
      />
      <div className="grid min-w-0 gap-3 sm:grid-cols-3">
        <Selector
          label={t("kind")}
          value={kind}
          options={[
            ...AUTHORING_QUESTION_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) })),
            { value: GROUP, label: tLive("statementGroup") },
          ]}
          onChange={changeKind}
          isDisabled={pending}
        />
        <Selector
          label={t("difficulty")}
          value={input.difficulty}
          options={Object.values(QUESTION_DIFFICULTIES).map((value) => ({
            value,
            label: t(`difficulties.${value}`),
          }))}
          onChange={(value) => {
            const difficulty = Object.values(QUESTION_DIFFICULTIES).find((item) => item === value);
            if (difficulty) change({ difficulty });
          }}
          isDisabled={pending}
        />
        <Selector
          label={t("language")}
          value={input.language ?? ""}
          options={[
            { value: "", label: tBank("noLanguage") },
            ...Object.values(COURSE_LANGUAGES).map((value) => ({
              value,
              label: tLearning(`languages.${value}`),
            })),
          ]}
          onChange={(value) =>
            change({ language: Object.values(COURSE_LANGUAGES).find((item) => item === value) })
          }
          isDisabled={pending}
        />
      </div>
      {input.statementGroup || choiceQuestionKind(input.kind) ? (
        <ChoiceOptionsEditor
          value={input}
          onChange={change}
          isDisabled={pending}
          isStatementSet={input.statementGroup}
        />
      ) : input.kind === QUESTION_KINDS.MATCHING || input.kind === QUESTION_KINDS.ORDERING ? (
        <StructuredQuestionEditor value={input} onChange={change} />
      ) : input.kind === QUESTION_KINDS.SHORT_ANSWER ? (
        <TextArea
          label={t("acceptedAnswers")}
          description={t("exactNote")}
          value={input.acceptedAnswersText}
          onChange={(acceptedAnswersText) => change({ acceptedAnswersText })}
          rows={3}
          isRequired
          isDisabled={pending}
        />
      ) : (
        <p className="rounded-control bg-info-subtle p-3 text-sm">{t("manualGuideNote")}</p>
      )}
      <TextArea
        label={t(input.kind === QUESTION_KINDS.ESSAY ? "manualGuide" : "rationale")}
        value={input.rationale}
        onChange={(rationale) => change({ rationale })}
        rows={2}
        isDisabled={pending}
      />
      {problem ? (
        <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {tLive(`problems.${problem}`)}
        </p>
      ) : null}
      <UnsavedGuard isDirty={isDirty && !create.isSuccess} />
      {saved && failure instanceof ApiError && failure.status === HTTP_STATUS.PRECONDITION_FAILED ? (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-control bg-danger-subtle p-3">
          <p className="text-sm text-danger">{tLive("conflictKeep")}</p>
          <Button
            size="sm"
            variant="secondary"
            label={tLive("openLatest")}
            href={STUDIO_ROUTES.studioQuestion(saved.id)}
            target="_blank"
          />
        </div>
      ) : failure ? (
        <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {getApiErrorMessage(failure, tRoot, {
            codeMessages: { ...QUESTION_BANK_ERROR_MESSAGES, ...MEDIA_QUESTION_ERROR_MESSAGES },
          })}
        </p>
      ) : null}
      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="sm"
          label={tLive(saved ? "saveQuestion" : "createQuestion")}
          isLoading={pending}
        />
      </div>
    </form>
  );
}
