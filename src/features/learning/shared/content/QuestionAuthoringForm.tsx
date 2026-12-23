"use client";
import { ChoiceOptionsEditor } from "./ChoiceOptionsEditor";
import { StructuredQuestionEditor } from "./StructuredQuestionEditor";
import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { COURSE_LANGUAGES, COURSE_SKILLS } from "@/entities/learning/learning.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { INSTRUCTOR_ACTION_DELAY, INSTRUCTOR_ERRORS } from "@/entities/instructor/model/instructor.constants";
import {
  AUTHORING_QUESTION_KINDS,
  BOOLEAN_OPTIONS,
  newQuestionDraftKey,
  QUESTION_ACTIONS,
  QUESTION_ERRORS,
} from "@/entities/instructor/questions/questionAuthoring.constants";
import {
  choiceQuestionKind,
  questionPayloadOf,
} from "@/entities/instructor/questions/questionAuthoring.validation";
import type {
  AuthoredQuestion,
  AuthoredRevision,
  QuestionFormDraft,
  QuestionFormValue,
} from "@/entities/instructor/questions/questionAuthoring.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { QuestionPayloadView } from "@/features/learning/shared/content/QuestionPayloadView";
const FIELD_ERROR = "error" as const;
export function QuestionAuthoringForm({
  draft,
  question,
  revision,
  area = CONTENT_AREAS.TEACHING,
  onSaved,
}: {
  area?: ContentArea;
  onSaved?: (id: string) => void;
  draft: QuestionFormDraft;
  question?: AuthoredQuestion;
  revision?: AuthoredRevision;
}) {
  const t = useTranslations("instructor.questions");
  const tBank = useTranslations("teaching.banks");
  const tRoot = useTranslations("instructor");
  const tLearning = useTranslations("learning");
  const preview = useInstructorPreview();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [error, setError] = useState<InstructorError | null>(null);
  const [saved, setSaved] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const actor = preview.contentActor(area);
  const key = question && revision ? `${question.id}:${revision.id}` : newQuestionDraftKey(draft.bankId);
  const input = draft.value;
  const banks = preview.model.questionBanks.filter((bank) =>
    canWriteQuestionBank(actor.persona, bank, actor.userId),
  );
  const dirty = !revision || JSON.stringify(questionPayloadOf(input)) !== JSON.stringify(revision.payload);
  function change(value: Partial<QuestionFormValue>) {
    preview.updateQuestionDraft(key, { ...draft, value: { ...input, ...value } }, area);
    setSaved(false);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !dirty || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)) return;
    busy.current = true;
    setPending(true);
    setError(null);
    const generation = preview.generation;
    const firstSubject = input.subject?.trim() || tBank("defaultSubject");
    const command =
      question && revision
        ? {
            kind: QUESTION_ACTIONS.SAVE,
            questionId: question.id,
            revisionId: revision.id,
            expectedRevision: draft.expectedRevision,
            value: input,
          }
        : {
            kind: QUESTION_ACTIONS.CREATE,
            bankId: draft.bankId,
            newBank: banks.length ? undefined : { name: tBank("defaultName"), subject: firstSubject },
            creationKey: draft.creationKey,
            // A first question needs no subject either: the bank made for it lends its own.
            value: banks.length || input.language ? input : { ...input, subject: firstSubject },
          };
    await new Promise<void>((resolve) => setTimeout(resolve, INSTRUCTOR_ACTION_DELAY));
    const result = preview.applyQuestion(command, generation, area);
    busy.current = false;
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setReviewed(false);
      return;
    }
    setSaved(true);
    if (onSaved) onSaved(result.questionId);
    else if (!question) router.push(STUDIO_ROUTES.studioQuestion(result.questionId));
  }
  return (
    <form className="flex min-w-0 flex-col gap-4" onSubmit={submit} noValidate aria-busy={pending}>
      {!question ? (
        <>
          {banks.length ? (
            <Selector
              label={tBank("bank")}
              value={draft.bankId ?? ""}
              options={banks.map((bank) => ({ value: bank.id, label: bank.name }))}
              onChange={(bankId) => preview.selectQuestionBank(bankId, area)}
            />
          ) : null}
        </>
      ) : null}
      {draft.bankId || !banks.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput
            label={tBank("subject")}
            value={input.subject ?? ""}
            onChange={(subject) => change({ subject })}
          />
          <TextInput
            label={tBank("topic")}
            value={input.topic ?? ""}
            onChange={(topic) => change({ topic })}
          />
          <TextInput
            label={tBank("objective")}
            value={input.objective ?? ""}
            onChange={(objective) => change({ objective })}
          />
        </div>
      ) : null}
      <TextArea
        label={t("prompt")}
        value={input.prompt}
        onChange={(prompt) => change({ prompt })}
        rows={3}
        isRequired
        isDisabled={pending}
        status={
          error === QUESTION_ERRORS.REQUIRED
            ? { type: FIELD_ERROR, message: tRoot(`errors.${error}`) }
            : undefined
        }
      />
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Selector
          label={t("kind")}
          value={input.kind}
          options={AUTHORING_QUESTION_KINDS.map((value) => ({ value, label: t(`kinds.${value}`) }))}
          onChange={(value) => {
            const kind = AUTHORING_QUESTION_KINDS.find((item) => item === value);
            if (kind)
              change({
                kind,
                ...(kind === QUESTION_KINDS.TRUE_FALSE
                  ? {
                      options: BOOLEAN_OPTIONS.map((item) => ({ ...item })),
                      correctOptionId: "",
                      correctOptionIds: [],
                    }
                  : {}),
              });
          }}
          isDisabled={pending}
        />
        <TextInput
          label={t("points")}
          value={input.points}
          onChange={(points) => change({ points })}
          inputMode="decimal"
          isRequired
          isDisabled={pending}
          status={
            error === QUESTION_ERRORS.POINTS
              ? { type: FIELD_ERROR, message: tRoot(`errors.${error}`) }
              : undefined
          }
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
          onChange={(value) => {
            const language = Object.values(COURSE_LANGUAGES).find((item) => item === value);
            change({ language, skill: language ? input.skill : undefined });
          }}
          isDisabled={pending}
        />
        <Selector
          label={t("skill")}
          value={input.skill ?? ""}
          options={[
            { value: "", label: tBank("noLanguageSkill") },
            ...Object.values(COURSE_SKILLS).map((value) => ({
              value,
              label: tLearning(`skills.${value}`),
            })),
          ]}
          onChange={(value) => {
            const skill = Object.values(COURSE_SKILLS).find((item) => item === value);
            change({ skill });
          }}
          isDisabled={pending}
        />
      </div>
      {choiceQuestionKind(input.kind) ? (
        <ChoiceOptionsEditor value={input} onChange={change} isDisabled={pending} />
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
          status={
            error === QUESTION_ERRORS.ANSWERS
              ? { type: FIELD_ERROR, message: tRoot(`errors.${error}`) }
              : undefined
          }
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
      {error ? (
        <p role="alert" tabIndex={-1} className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
          {tRoot(`errors.${error}`)}
        </p>
      ) : null}
      {error === INSTRUCTOR_ERRORS.CONFLICT ? (
        <div className="rounded-control border border-border p-3">
          <h3 className="mb-3 text-sm font-semibold">{t("currentSaved")}</h3>
          {revision ? <QuestionPayloadView payload={revision.payload} showAnswers /> : null}
          <CheckboxInput
            className="mt-3"
            size="sm"
            label={t("reviewCurrent")}
            value={reviewed}
            isDisabled={pending}
            onChange={(value) => {
              setReviewed(value);
              if (value && question) preview.reviewQuestionDraft(key, question.revision);
            }}
          />
        </div>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-success">
          {t("saved")}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-fg-muted">{t(dirty ? "unsaved" : "stored")}</p>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          label={t(question ? "save" : "create")}
          isLoading={pending}
          isDisabled={!dirty || (error === INSTRUCTOR_ERRORS.CONFLICT && !reviewed)}
        />
      </div>
    </form>
  );
}
