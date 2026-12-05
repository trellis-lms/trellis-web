"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { FileText, Plus, Search } from "@/ui/icons/lucide";
import { TEACHING_CONTEXTS, INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import {
  canReadQuestion,
  questionRevisionFrozen,
} from "@/entities/instructor/questions/questionAuthoring.selectors";
import {
  QUESTION_FILTER_ALL,
  QUESTION_FILTER_STATES,
} from "@/entities/instructor/questions/questionAuthoring.constants";
import { editableQuestionKind } from "@/entities/instructor/questions/questionAuthoring.validation";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { QuestionBankManager } from "./QuestionBankManager";
export function InstructorQuestionBank() {
  const t = useTranslations("instructor.questions");
  const tBank = useTranslations("teaching.banks");
  const tIntegration = useTranslations("instructor.integrations");
  const tLearning = useTranslations("learning");
  const preview = useInstructorPreview();
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState(QUESTION_FILTER_ALL);
  const [kind, setKind] = useState(QUESTION_FILTER_ALL);
  const [state, setState] = useState(QUESTION_FILTER_ALL);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState(QUESTION_FILTER_ALL);
  if (!instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.QUESTION_READ))
    return <EmptyState title={t("denied")} description={t("deniedNote")} />;
  const assigned = preview.model.courses.filter(preview.canRead);
  const own = preview.model.questionBank.filter((item) =>
    canReadQuestion(preview.model, preview.persona, item, preview.userId),
  );
  const questions = own.filter((question) => {
    const latest = question.revisions.at(-1);
    if (!latest) return false;
    const frozen = questionRevisionFrozen(preview.model, latest.id);
    return (
      (course === QUESTION_FILTER_ALL || question.courseSlug === course) &&
      (kind === QUESTION_FILTER_ALL || latest.payload.kind === kind) &&
      (state === QUESTION_FILTER_ALL ||
        (state === QUESTION_FILTER_STATES.FROZEN
          ? frozen
          : state === QUESTION_FILTER_STATES.VIEW_ONLY
            ? !editableQuestionKind(latest.payload.kind)
            : !frozen && editableQuestionKind(latest.payload.kind))) &&
      latest.payload.prompt.toLowerCase().includes(search.trim().toLowerCase()) &&
      (latest.payload.subject ?? "").toLowerCase().includes(subject.trim().toLowerCase()) &&
      (latest.payload.topic ?? "").toLowerCase().includes(topic.trim().toLowerCase()) &&
      (difficulty === QUESTION_FILTER_ALL || latest.payload.difficulty === difficulty)
    );
  });
  const writable =
    instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.QUESTION_WRITE) &&
    instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            label={tIntegration("importTitle")}
            href={STUDIO_ROUTES.studioQuestionImport}
          />
          <p className="mt-1 text-sm text-fg-muted">{t("description")}</p>
        </div>
        {writable ? (
          <Button
            variant="primary"
            size="sm"
            icon={<Icon icon={Plus} size="sm" />}
            label={t("create")}
            href={STUDIO_ROUTES.studioNewQuestion}
          />
        ) : null}
      </header>
      <QuestionBankManager />
      <section className="min-w-0 rounded-card border border-border bg-surface p-4">
        <TextInput label={t("search")} value={search} onChange={setSearch} startIcon={Search} type="search" />
        <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-3">
          <Selector
            label={t("course")}
            value={course}
            onChange={setCourse}
            options={[
              { value: QUESTION_FILTER_ALL, label: t("allCourses") },
              ...assigned.map((item) => ({ value: item.course.slug, label: item.course.title })),
            ]}
          />
          <Selector
            label={t("kind")}
            value={kind}
            onChange={setKind}
            options={[
              { value: QUESTION_FILTER_ALL, label: t("allKinds") },
              ...Object.values(QUESTION_KINDS).map((value) => ({
                value,
                label: t(`kinds.${value}`),
              })),
            ]}
          />
          <Selector
            label={t("status")}
            value={state}
            onChange={setState}
            options={Object.values(QUESTION_FILTER_STATES).map((value) => ({
              value,
              label: t(`filterStates.${value}`),
            }))}
          />
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        <TextInput label={tBank("subjectFilter")} value={subject} onChange={setSubject} />
        <TextInput label={tBank("topicFilter")} value={topic} onChange={setTopic} />
        <Selector
          label={t("difficulty")}
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: QUESTION_FILTER_ALL, label: tBank("allDifficulties") },
            ...Object.values(QUESTION_DIFFICULTIES).map((value) => ({
              value,
              label: t(`difficulties.${value}`),
            })),
          ]}
        />
      </div>
      <p role="status" className="text-xs text-fg-muted">
        {t("resultCount", { count: questions.length })}
      </p>
      {!questions.length ? (
        <EmptyState
          icon={<Icon icon={FileText} size="lg" />}
          title={
            !own.length && preview.context === TEACHING_CONTEXTS.PERSONAL
              ? tBank("emptyQuestions")
              : t(own.length ? "noMatches" : "empty")
          }
          description={
            !own.length && preview.context === TEACHING_CONTEXTS.PERSONAL
              ? tBank("emptyQuestionsNote")
              : t(own.length ? "noMatchesNote" : "emptyNote")
          }
        />
      ) : (
        <ul className="grid min-w-0 gap-3 xl:grid-cols-2">
          {questions.map((question) => {
            const revision = question.revisions.at(-1);
            if (!revision) return null;
            const frozen = questionRevisionFrozen(preview.model, revision.id);
            return (
              <li
                key={question.id}
                className="flex min-w-0 flex-col rounded-card border border-border bg-surface p-4"
              >
                <p className="text-xs text-fg-muted">
                  {preview.model.questionBanks.find((bank) => bank.id === question.bankId)?.name ??
                    assigned.find((item) => item.course.slug === question.courseSlug)?.course.title}
                </p>
                <h2 className="mt-2 text-base font-semibold break-words">{revision.payload.prompt}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge label={t(`kinds.${revision.payload.kind}`)} />
                  <Badge
                    variant={frozen ? "info" : "neutral"}
                    label={t(
                      !editableQuestionKind(revision.payload.kind) ? "viewOnly" : frozen ? "frozen" : "draft",
                    )}
                  />
                  {revision.payload.language ? (
                    <Badge label={tLearning(`languages.${revision.payload.language}`)} />
                  ) : null}
                  {revision.payload.subject ? <Badge label={revision.payload.subject} /> : null}
                </div>
                <p className="mt-3 text-xs text-fg-muted">
                  {t("cardSummary", {
                    number: revision.number,
                    count: question.revisions.length,
                    points: revision.payload.points,
                  })}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                  {t(
                    !editableQuestionKind(revision.payload.kind)
                      ? "unsupportedNote"
                      : !writable
                        ? "readOnly"
                        : frozen
                          ? "frozenNote"
                          : "draftNote",
                  )}
                </p>
                <div className="mt-4">
                  <Button
                    variant="secondary"
                    size="sm"
                    label={t("open")}
                    href={STUDIO_ROUTES.studioQuestion(question.id)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
