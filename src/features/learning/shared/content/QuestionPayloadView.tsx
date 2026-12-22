"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useTranslations } from "next-intl";
import { choiceQuestionKind } from "@/entities/instructor/questions/questionAuthoring.validation";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { QuestionPayload } from "@/entities/instructor/questions/questionAuthoring.types";
export function QuestionPayloadView({
  payload,
  showAnswers,
  points = payload.points,
}: {
  payload: QuestionPayload;
  showAnswers: boolean;
  /** What the question is worth where it is shown; the bank's own points outside an exam. */
  points?: number;
}) {
  const t = useTranslations("instructor.questions");
  const tLearning = useTranslations("learning");
  const tImport = useTranslations("importFirst.import");
  const tBank = useTranslations("teaching.banks");
  return (
    <div className="min-w-0">
      {payload.passage ? (
        <p className="mb-4 rounded-control bg-canvas p-4 text-sm whitespace-pre-wrap">{payload.passage}</p>
      ) : null}
      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
        <MathText text={payload.prompt} />
      </p>
      <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
        {payload.contentLanguage ? (
          <div>
            <dt className="text-fg-muted">{tImport("contentLanguage")}</dt>
            <dd className="mt-1 font-medium">{payload.contentLanguage}</dd>
          </div>
        ) : null}
        {payload.subject ? (
          <div>
            <dt className="text-fg-muted">{tBank("subject")}</dt>
            <dd className="mt-1 font-medium">{payload.subject}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-fg-muted">{t("kind")}</dt>
          <dd className="mt-1 font-medium">{t(`kinds.${payload.kind}`)}</dd>
        </div>
        <div>
          <dt className="text-fg-muted">{t("points")}</dt>
          <dd className="mt-1 font-medium">{t("pointsValue", { count: points })}</dd>
        </div>
        <div>
          <dt className="text-fg-muted">{t("difficulty")}</dt>
          <dd className="mt-1 font-medium">{t(`difficulties.${payload.difficulty}`)}</dd>
        </div>
        {payload.language ? (
          <div>
            <dt className="text-fg-muted">{t("language")}</dt>
            <dd className="mt-1 font-medium">{tLearning(`languages.${payload.language}`)}</dd>
          </div>
        ) : null}
        {payload.skill ? (
          <div>
            <dt className="text-fg-muted">{t("skill")}</dt>
            <dd className="mt-1 font-medium">{tLearning(`skills.${payload.skill}`)}</dd>
          </div>
        ) : null}
      </dl>
      {payload.options.length ? (
        <ol className="mt-4 space-y-2">
          {payload.options.map((option, index) => (
            <li key={option.id} className="rounded-control border border-border p-3 text-sm">
              <span className="mr-2 text-xs text-fg-muted">{t("optionNumber", { number: index + 1 })}</span>
              {option.text}
            </li>
          ))}
        </ol>
      ) : null}
      {payload.matching ? (
        <ul className="mt-4 space-y-2">
          {payload.matching.left.map((item, i) => (
            <li key={item.id}>
              {item.text} · {payload.matching?.right[i]?.text}
            </li>
          ))}
        </ul>
      ) : null}
      {payload.ordering ? (
        <ol className="mt-4 list-inside list-decimal space-y-2">
          {payload.ordering.items.map((item) => (
            <li key={item.id}>{item.text}</li>
          ))}
        </ol>
      ) : null}
      {showAnswers ? (
        <details className="mt-4 rounded-control bg-info-subtle p-3">
          <summary className="cursor-pointer text-sm font-medium">{t("answerReview")}</summary>
          {payload.matching ? (
            <ul className="mt-3 space-y-2">
              {payload.matching.answer.map((pair) => (
                <li key={pair.leftId}>
                  {payload.matching?.left.find((i) => i.id === pair.leftId)?.text} →{" "}
                  {payload.matching?.right.find((i) => i.id === pair.rightId)?.text}
                </li>
              ))}
            </ul>
          ) : payload.ordering ? (
            <ol className="mt-3 list-inside list-decimal space-y-2">
              {payload.ordering.answer.map((id) => (
                <li key={id}>{payload.ordering?.items.find((i) => i.id === id)?.text}</li>
              ))}
            </ol>
          ) : choiceQuestionKind(payload.kind) ? (
            <p className="mt-3 text-sm">
              {t("correctAnswerValue", {
                answer:
                  payload.kind === QUESTION_KINDS.MULTI_CHOICE
                    ? payload.options
                        .filter((item) => payload.correctOptionIds?.includes(item.id))
                        .map((item) => item.text)
                        .join(" · ") || t("noAnswer")
                    : (payload.options.find((item) => item.id === payload.correctOptionId)?.text ??
                      t("noAnswer")),
              })}
            </p>
          ) : payload.kind === QUESTION_KINDS.SHORT_ANSWER ? (
            <div className="mt-3">
              <p className="text-xs text-fg-muted">{t("acceptedAnswers")}</p>
              <ul className="mt-1 space-y-1 text-sm">
                {payload.acceptedAnswers.map((answer) => (
                  <li key={answer}>{answer}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-fg-muted">{t("exactNote")}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm">{t("manualGuideNote")}</p>
          )}
          <p className="mt-3 text-xs leading-relaxed text-fg-muted">{payload.rationale}</p>
        </details>
      ) : (
        <p className="mt-4 text-xs text-fg-muted">{t("answerRestricted")}</p>
      )}
    </div>
  );
}
