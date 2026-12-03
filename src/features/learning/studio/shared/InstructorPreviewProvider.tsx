"use client";

import {
  applyGradingCommand,
  canGradeSubmission,
  gradingContext,
} from "@/entities/instructor/grading.preview";
import { GRADING_DELEGATION_STATES } from "@/entities/instructor/grading.constants";
import type {
  GradingDraft,
  GradingCommand,
  GradingResult,
  GradingSubmission,
  GradeEntry,
} from "@/entities/instructor/grading.types";
import {
  TEACHING_FOUNDATIONS_ID,
  TEACHING_REMOVED_MEMBER_ID,
  NEW_ASSIGNMENT_KEY,
} from "@/entities/instructor/teachingGroups.constants";
import { applyTeachingCommand } from "@/entities/instructor/teachingGroups.preview";
import type {
  AssignmentInput,
  TeachingCommand,
  TeachingResult,
} from "@/entities/instructor/teachingGroups.types";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { canReadQuestion } from "@/entities/instructor/questionAuthoring.selectors";
import { applyQuestionCommand } from "@/entities/instructor/questionAuthoring.preview";
import { questionFormOf, questionPayloadOf } from "@/entities/instructor/questionAuthoring.validation";
import {
  NEW_QUESTION_DRAFT_KEY,
  QUESTION_ACTIONS,
  QUESTION_ERRORS,
} from "@/entities/instructor/questionAuthoring.constants";
import type {
  AuthoredQuestion,
  AuthoredRevision,
  QuestionCommand,
  QuestionFormDraft,
  QuestionResult,
} from "@/entities/instructor/questionAuthoring.types";
import { COURSE_SKILLS } from "@/entities/learning/learning.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio.constants";
import { applyVersionCommand } from "@/entities/instructor/courseVersion.preview";
import type { LessonRules, VersionCommand } from "@/entities/instructor/courseVersion.types";
import { VERSION_ACTIONS } from "@/entities/instructor/courseVersion.constants";
import { createInstructorModel } from "@/entities/instructor/instructor.fixtures";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_NOW,
} from "@/entities/instructor/instructor.constants";
import {
  instructorCan,
  instructorCanReadCourse,
  saveInstructorLesson,
} from "@/entities/instructor/instructor.preview";
import type {
  InstructorCourse,
  InstructorModel,
  InstructorOutcome,
  InstructorPersona,
  InstructorResult,
  LessonEdit,
  SaveInstructorLesson,
} from "@/entities/instructor/instructor.types";
import type { StudioLessonDraft } from "@/entities/learning/studio.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";

type RulesDraft = { value: LessonRules; expectedRevision: number };
type LessonDraft = { value: LessonEdit; expectedRevision: number };
type InstructorContextValue = {
  model: InstructorModel;
  persona: InstructorPersona;
  setPersona: (value: InstructorPersona) => void;
  screen: ScreenState;
  setScreen: (value: ScreenState) => void;
  outcome: InstructorOutcome;
  setOutcome: (value: InstructorOutcome) => void;
  reset: () => void;
  generation: number;
  canRead: (record: InstructorCourse) => boolean;
  canEdit: boolean;
  selectedLesson: (record: InstructorCourse) => string | undefined;
  selectLesson: (record: InstructorCourse, id: string) => void;
  draftFor: (record: InstructorCourse, lesson: StudioLessonDraft) => LessonDraft;
  updateDraft: (record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) => void;
  reviewDraft: (record: InstructorCourse, lesson: StudioLessonDraft) => void;
  selectedVersion: (record: InstructorCourse) => string;
  selectVersion: (record: InstructorCourse, id: string) => void;
  rulesDraftFor: (record: InstructorCourse, lessonId: string) => RulesDraft;
  updateRulesDraft: (record: InstructorCourse, lessonId: string, value: LessonRules) => void;
  reviewRulesDraft: (record: InstructorCourse, lessonId: string) => void;
  hasUnsaved: (record: InstructorCourse) => boolean;
  applyVersion: (command: VersionCommand, generation: number) => InstructorResult;
  questionDraft: (question: AuthoredQuestion, revision: AuthoredRevision) => QuestionFormDraft;
  newQuestionDraft: (course: InstructorCourse) => QuestionFormDraft;
  updateQuestionDraft: (key: string, value: QuestionFormDraft) => void;
  reviewQuestionDraft: (key: string, expectedRevision: number) => void;
  selectedQuestionRevision: (question: AuthoredQuestion) => string;
  selectQuestionRevision: (question: AuthoredQuestion, id: string) => void;
  applyQuestion: (command: QuestionCommand, generation: number) => QuestionResult;
  assignmentDrafts: Record<string, AssignmentInput>;
  updateAssignmentDraft: (key: string, input: AssignmentInput) => void;
  applyTeaching: (command: TeachingCommand, generation: number) => TeachingResult;
  membershipChanged: () => void;
  notificationFailed: boolean;
  setNotificationFailed: (value: boolean) => void;
  gradingDraftFor: (submission: GradingSubmission) => GradingDraft;
  updateGradingDraft: (submissionId: string, draft: GradingDraft) => void;
  savedGradingFeedback: Record<string, string>;
  saveGradingFeedback: (submissionId: string) => void;
  applyGrading: (command: GradingCommand, generation: number) => GradingResult;
  reviewGradingDraft: (submissionId: string) => void;
  simulateConcurrentGrade: (submissionId: string) => void;
  revokeGradingDelegations: () => void;
  save: (command: SaveInstructorLesson, generation: number) => InstructorResult;
};
const InstructorContext = createContext<InstructorContextValue | null>(null);
function initialEdit(lesson: StudioLessonDraft): LessonEdit {
  return { ...lesson, duration: String(lesson.durationMinutes) };
}
const lessonKey = (record: InstructorCourse, id: string) =>
  `${record.course.slug}:${record.versioning.draft?.id}:${id}`;

export function InstructorPreviewProvider({ children }: { children: ReactNode }) {
  const [model, setModel] = useState(createInstructorModel);
  const current = useRef(model);
  const [persona, setPersonaState] = useState<InstructorPersona>(INSTRUCTOR_PERSONAS.INSTRUCTOR);
  const actor = useRef(persona);
  const [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY);
  const [outcome, setOutcomeState] = useState<InstructorOutcome>(INSTRUCTOR_OUTCOMES.SUCCESS);
  const nextOutcome = useRef(outcome);
  const [generation, setGeneration] = useState(0);
  const epoch = useRef(generation);
  const [drafts, setDrafts] = useState<Record<string, LessonDraft>>({});
  const [versions, setVersions] = useState<Record<string, string>>({});
  const [ruleDrafts, setRuleDrafts] = useState<Record<string, RulesDraft>>({});
  const [questionDrafts, setQuestionDrafts] = useState<Record<string, QuestionFormDraft>>({});
  const [questionVersions, setQuestionVersions] = useState<Record<string, string>>({});
  const [assignmentDrafts, setAssignmentDrafts] = useState<Record<string, AssignmentInput>>({});
  const [notificationFailed, setNotificationFailed] = useState(false);
  const [gradingDrafts, setGradingDrafts] = useState<Record<string, GradingDraft>>({});
  const [savedGradingFeedback, setSavedGradingFeedback] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Record<string, string>>({});
  const canRead = (record: InstructorCourse) => instructorCanReadCourse(persona, record);
  const canEdit = instructorCan(persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE);
  function reset() {
    const next = createInstructorModel();
    current.current = next;
    setModel(next);
    setDrafts({});
    setQuestionDrafts({});
    setAssignmentDrafts({});
    setGradingDrafts({});
    setSavedGradingFeedback({});
    setRuleDrafts({});
    setSelected({});
    setNotificationFailed(false);
    setQuestionVersions({});
    setVersions({});
    epoch.current += 1;
    setGeneration(epoch.current);
    setScreen(SCREEN_STATES.READY);
    nextOutcome.current = INSTRUCTOR_OUTCOMES.SUCCESS;
    setOutcomeState(INSTRUCTOR_OUTCOMES.SUCCESS);
  }
  function setPersona(value: InstructorPersona) {
    actor.current = value;
    setPersonaState(value);
    setDrafts({});
    setQuestionDrafts({});
    setAssignmentDrafts({});
    setGradingDrafts({});
    setSavedGradingFeedback({});
    setRuleDrafts({});
    epoch.current += 1;
    setGeneration(epoch.current);
  }
  function setOutcome(value: InstructorOutcome) {
    nextOutcome.current = value;
    setOutcomeState(value);
  }
  function draftFor(record: InstructorCourse, lesson: StudioLessonDraft): LessonDraft {
    return (
      drafts[lessonKey(record, lesson.id)] ?? {
        value: initialEdit(lesson),
        expectedRevision: record.lessonRevisions[lesson.id] ?? record.revision,
      }
    );
  }
  function updateDraft(record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) {
    if (
      !instructorCanReadCourse(actor.current, record) ||
      !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)
    ) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record, lesson.id);
      return {
        ...previous,
        [key]: {
          value,
          expectedRevision:
            previous[key]?.expectedRevision ?? record.lessonRevisions[lesson.id] ?? record.revision,
        },
      };
    });
  }
  function reviewDraft(record: InstructorCourse, lesson: StudioLessonDraft) {
    const latest = current.current.courses.find(
      (item) => item.course.slug === record.course.slug && instructorCanReadCourse(actor.current, item),
    );
    if (!latest || !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)) {
      return;
    }
    const revision = latest.lessonRevisions[lesson.id];
    if (revision === undefined) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record, lesson.id);
      const draft = previous[key];
      return draft ? { ...previous, [key]: { ...draft, expectedRevision: revision } } : previous;
    });
  }
  function save(command: SaveInstructorLesson, expectedGeneration: number): InstructorResult {
    if (expectedGeneration !== epoch.current) {
      return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    }
    const requestedOutcome = nextOutcome.current;
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    const result = saveInstructorLesson(current.current, command, {
      persona: actor.current,
      outcome: requestedOutcome,
    });
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
      setDrafts((previous) => {
        const target = `${command.courseSlug}:${command.draftId}:${command.lesson.id}`;
        return Object.fromEntries(Object.entries(previous).filter(([key]) => key !== target));
      });
    }
    return result;
  }
  function rulesDraftFor(record: InstructorCourse, lessonId: string): RulesDraft {
    return (
      ruleDrafts[lessonKey(record, lessonId)] ?? {
        value: record.versioning.rules[lessonId] ?? { prerequisites: [], outcomeIds: [] },
        expectedRevision: record.revision,
      }
    );
  }
  function hasUnsaved(record: InstructorCourse): boolean {
    return record.lessons.some((lesson) => {
      const input = drafts[lessonKey(record, lesson.id)]?.value;
      const rules = ruleDrafts[lessonKey(record, lesson.id)]?.value;
      return (
        Boolean(
          input &&
          (input.title !== lesson.title ||
            input.description !== lesson.description ||
            input.kind !== lesson.kind ||
            input.duration !== String(lesson.durationMinutes)),
        ) || Boolean(rules && JSON.stringify(rules) !== JSON.stringify(record.versioning.rules[lesson.id]))
      );
    });
  }
  function applyVersion(command: VersionCommand, expectedGeneration: number): InstructorResult {
    if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    const record = current.current.courses.find((item) => item.course.slug === command.courseSlug);
    const nextCommand =
      command.kind === VERSION_ACTIONS.PUBLISH && record
        ? { ...command, hasUnsaved: hasUnsaved(record) }
        : command;
    const result = applyVersionCommand(current.current, nextCommand, {
      persona: actor.current,
      outcome: nextOutcome.current,
    });
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
      if (command.kind === VERSION_ACTIONS.RULES) {
        setRuleDrafts((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(
              ([key]) => key !== `${command.courseSlug}:${command.draftId}:${command.lessonId}`,
            ),
          ),
        );
      } else {
        setVersions((previous) =>
          Object.fromEntries(Object.entries(previous).filter(([key]) => key !== command.courseSlug)),
        );
      }
    }
    return result;
  }
  function applyQuestion(command: QuestionCommand, expectedGeneration: number): QuestionResult {
    if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    if (command.kind === QUESTION_ACTIONS.PIN || command.kind === QUESTION_ACTIONS.ADD) {
      const id = command.kind === QUESTION_ACTIONS.PIN ? command.toRevisionId : command.revisionId;
      const question = current.current.questionBank.find(
        (item) =>
          canReadQuestion(current.current, actor.current, item) &&
          item.revisions.some((revision) => revision.id === id),
      );
      const revision = question?.revisions.find((item) => item.id === id);
      const unsaved = question ? questionDrafts[`${question.id}:${id}`]?.value : undefined;
      if (
        revision &&
        unsaved &&
        JSON.stringify(questionPayloadOf(unsaved)) !== JSON.stringify(revision.payload)
      )
        return { ok: false, error: QUESTION_ERRORS.UNSAVED };
    }
    const result = applyQuestionCommand(current.current, command, {
      persona: actor.current,
      outcome: nextOutcome.current,
    });
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
      setQuestionVersions((previous) => ({ ...previous, [result.questionId]: result.revisionId }));
      if (command.kind === QUESTION_ACTIONS.CREATE || command.kind === QUESTION_ACTIONS.SAVE) {
        const target =
          command.kind === QUESTION_ACTIONS.CREATE
            ? NEW_QUESTION_DRAFT_KEY
            : `${command.questionId}:${command.revisionId}`;
        setQuestionDrafts((previous) =>
          Object.fromEntries(Object.entries(previous).filter(([key]) => key !== target)),
        );
      }
    }
    return result;
  }
  function gradingDraftFor(submission: GradingSubmission): GradingDraft {
    const latest = submission.grades.at(-1);
    const context = gradingContext(model, submission);
    return (
      gradingDrafts[submission.id] ?? {
        expectedRevision: submission.revision,
        scores: Object.fromEntries(
          (context?.rubric.criteria ?? []).map((criterion) => [
            criterion.id,
            latest?.scores[criterion.id] === undefined ? "" : String(latest.scores[criterion.id]),
          ]),
        ),
        feedback: latest?.feedback ?? "",
        reason: "",
      }
    );
  }
  return (
    <InstructorContext.Provider
      value={{
        model,
        persona,
        setPersona,
        screen,
        setScreen,
        outcome,
        setOutcome,
        reset,
        generation,
        canRead,
        canEdit,
        selectedLesson: (record) => selected[record.course.slug] ?? record.lessons[0]?.id,
        selectLesson: (record, id) => {
          if (canRead(record) && record.lessons.some((item) => item.id === id)) {
            setSelected((previous) => ({ ...previous, [record.course.slug]: id }));
          }
        },
        draftFor,
        updateDraft,
        save,
        reviewDraft,
        selectedVersion: (record) =>
          versions[record.course.slug] ??
          record.versioning.draft?.id ??
          record.versioning.history.at(-1)?.id ??
          "",
        selectVersion: (record, id) => {
          if (
            canRead(record) &&
            (record.versioning.draft?.id === id || record.versioning.history.some((item) => item.id === id))
          )
            setVersions((previous) => ({ ...previous, [record.course.slug]: id }));
        },
        rulesDraftFor,
        updateRulesDraft: (record, lessonId, value) => {
          if (!canRead(record) || !canEdit || !record.versioning.draft) return;
          const key = lessonKey(record, lessonId);
          setRuleDrafts((previous) => ({
            ...previous,
            [key]: { value, expectedRevision: previous[key]?.expectedRevision ?? record.revision },
          }));
        },
        reviewRulesDraft: (record, lessonId) => {
          const key = lessonKey(record, lessonId);
          setRuleDrafts((previous) =>
            previous[key]
              ? { ...previous, [key]: { ...previous[key], expectedRevision: record.revision } }
              : previous,
          );
        },
        hasUnsaved,
        applyVersion,
        questionDraft: (question, revision) =>
          questionDrafts[`${question.id}:${revision.id}`] ?? {
            courseSlug: question.courseSlug,
            value: questionFormOf(revision),
            expectedRevision: question.revision,
            creationKey: question.creationKey ?? question.id,
          },
        newQuestionDraft: (course) =>
          questionDrafts[NEW_QUESTION_DRAFT_KEY] ?? {
            courseSlug: course.course.slug,
            expectedRevision: 0,
            creationKey: `${generation}:question-${model.questionSequence}`,
            value: {
              prompt: "",
              kind: QUESTION_KINDS.SINGLE_CHOICE,
              points: "1",
              difficulty: QUESTION_DIFFICULTIES.EASY,
              language: course.course.language,
              skill: COURSE_SKILLS.READING,
              options: [
                { id: "option-1", text: "" },
                { id: "option-2", text: "" },
              ],
              correctOptionId: "",
              acceptedAnswersText: "",
              rationale: "",
              nextOptionNumber: 3,
            },
          },
        updateQuestionDraft: (key, value) => {
          if (
            !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.QUESTION_WRITE) ||
            !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.ANSWER_READ)
          )
            return;
          setQuestionDrafts((previous) => ({ ...previous, [key]: value }));
        },
        reviewQuestionDraft: (key, expectedRevision) =>
          setQuestionDrafts((previous) =>
            previous[key] ? { ...previous, [key]: { ...previous[key], expectedRevision } } : previous,
          ),
        selectedQuestionRevision: (question) =>
          questionVersions[question.id] ?? question.revisions.at(-1)?.id ?? "",
        selectQuestionRevision: (question, id) => {
          if (question.revisions.some((item) => item.id === id))
            setQuestionVersions((previous) => ({ ...previous, [question.id]: id }));
        },
        applyQuestion,
        gradingDraftFor,
        savedGradingFeedback,
        updateGradingDraft: (id, draft) => {
          const submission = current.current.gradingSubmissions.find(
            (item) => item.id === id && canGradeSubmission(current.current, actor.current, item),
          );
          if (submission) setGradingDrafts((previous) => ({ ...previous, [id]: draft }));
        },
        saveGradingFeedback: (id) => {
          const submission = current.current.gradingSubmissions.find(
            (item) => item.id === id && canGradeSubmission(current.current, actor.current, item),
          );
          if (submission)
            setSavedGradingFeedback((previous) => ({
              ...previous,
              [id]: gradingDraftFor(submission).feedback,
            }));
        },
        reviewGradingDraft: (id) => {
          const submission = current.current.gradingSubmissions.find(
            (item) => item.id === id && canGradeSubmission(current.current, actor.current, item),
          );
          if (submission)
            setGradingDrafts((previous) =>
              previous[id]
                ? { ...previous, [id]: { ...previous[id], expectedRevision: submission.revision } }
                : previous,
            );
        },
        applyGrading: (command, expectedGeneration) => {
          if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
          const result = applyGradingCommand(current.current, command, {
            persona: actor.current,
            outcome: nextOutcome.current,
          });
          setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
          if (result.ok) {
            current.current = result.model;
            setModel(result.model);
            setGradingDrafts((previous) =>
              Object.fromEntries(Object.entries(previous).filter(([id]) => id !== command.submissionId)),
            );
          }
          return result;
        },
        simulateConcurrentGrade: (id) => {
          const submission = current.current.gradingSubmissions.find(
            (item) => item.id === id && canGradeSubmission(current.current, actor.current, item),
          );
          if (!submission) return;
          const context = gradingContext(current.current, submission);
          if (!context) return;
          const entry: GradeEntry = {
            id: `grade-${current.current.gradeSequence}`,
            actor: "Second reviewer",
            at: INSTRUCTOR_NOW,
            rubricId: submission.rubricId,
            scores: Object.fromEntries(
              context.rubric.criteria.map((criterion, index) => [
                criterion.id,
                index === 0 ? Math.min(1, criterion.max) : 0,
              ]),
            ),
            feedback: "A second sample reviewer completed a review.",
            reason: "Concurrent review scenario",
          };
          const next = {
            ...current.current,
            gradeSequence: current.current.gradeSequence + 1,
            gradingSubmissions: current.current.gradingSubmissions.map((item) =>
              item === submission
                ? { ...item, revision: item.revision + 1, grades: [...item.grades, entry] }
                : item,
            ),
          };
          current.current = next;
          setModel(next);
        },
        revokeGradingDelegations: () => {
          const next = {
            ...current.current,
            submissionDelegations: current.current.submissionDelegations.map((item) => ({
              ...item,
              state: GRADING_DELEGATION_STATES.REVOKED,
            })),
          };
          current.current = next;
          setModel(next);
        },
        assignmentDrafts,
        updateAssignmentDraft: (key, input) =>
          setAssignmentDrafts((previous) => ({ ...previous, [key]: input })),
        notificationFailed,
        setNotificationFailed,
        membershipChanged: () => {
          const next = {
            ...current.current,
            teachingCohorts: current.current.teachingCohorts.map((item) =>
              item.id === TEACHING_FOUNDATIONS_ID
                ? {
                    ...item,
                    revision: item.revision + 1,
                    members: item.members.filter((member) => member.id !== TEACHING_REMOVED_MEMBER_ID),
                  }
                : item,
            ),
          };
          current.current = next;
          setModel(next);
        },
        applyTeaching: (command, expectedGeneration) => {
          if (expectedGeneration !== epoch.current) return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
          const result = applyTeachingCommand(current.current, command, {
            persona: actor.current,
            outcome: nextOutcome.current,
          });
          setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
          if (result.ok) {
            current.current = result.model;
            setModel(result.model);
            setAssignmentDrafts((previous) =>
              Object.fromEntries(
                Object.entries(previous).filter(
                  ([key]) => key !== (command.input.assignmentId || NEW_ASSIGNMENT_KEY),
                ),
              ),
            );
          }
          return result;
        },
      }}
    >
      {children}
    </InstructorContext.Provider>
  );
}
export function useOptionalInstructorPreview(): InstructorContextValue | null {
  return useContext(InstructorContext);
}
export function useInstructorPreview(): InstructorContextValue {
  const context = useOptionalInstructorPreview();
  if (!context) {
    throw new Error("Instructor preview requires its provider");
  }
  return context;
}
