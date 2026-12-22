import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_OUTCOMES as O,
} from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import {
  canWriteQuestionBank,
  canReadQuestionBank,
} from "@/entities/instructor/questions/questionBank.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import type {
  InstructorModel,
  InstructorActor,
  InstructorResult,
} from "@/entities/instructor/model/instructor.types";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { validateQuestionPayload } from "./question.validation";
import { allocateScorePoints, scoreUnits } from "./scoring";
import { SCORING_POLICIES } from "./scoring.constants";
import { STANDALONE_ID_PREFIX, STANDALONE_RUBRIC_CRITERION } from "./assessmentDefinition.constants";
import type {
  DefinitionCommand,
  StandaloneAssessment,
  StandaloneAssessmentSource,
} from "./assessmentDefinition.types";

export function resolveStandaloneAssessment(model: InstructorModel, source: StandaloneAssessmentSource) {
  const definition = model.standaloneAssessments.find((item) => item.id === source.assessmentId);
  const revision = definition?.revisions.find((item) => item.id === source.pinnedRevisionId);
  const bank = revision && model.questionBanks.find((item) => item.id === revision.bankId);
  return definition && revision && bank ? { definition, revision, bank } : null;
}
export function canReadStandaloneAssessment(
  model: InstructorModel,
  source: StandaloneAssessmentSource,
  actor: InstructorActor,
) {
  const resolved = resolveStandaloneAssessment(model, source);
  return Boolean(
    resolved &&
    resolved.definition.ownerId === actor.userId &&
    canReadQuestionBank(actor.persona, resolved.bank, actor.userId),
  );
}
export function publishStandaloneAssessment(
  model: InstructorModel,
  command: DefinitionCommand,
  actor: InstructorActor,
): InstructorResult {
  if (!actor.now || !Number.isFinite(Date.parse(actor.now))) return { ok: false, error: E.REQUIRED };
  const bank = model.questionBanks.find(
    (item) => item.id === command.bankId && canWriteQuestionBank(actor.persona, item, actor.userId),
  );
  if (!bank || !actor.userId || !instructorCan(actor.persona, C.ASSESSMENT_WRITE))
    return { ok: false, error: E.FORBIDDEN };
  const current = command.assessmentId
    ? model.standaloneAssessments.find(
        (item) =>
          item.id === command.assessmentId && item.ownerId === actor.userId && item.scope === bank.scope,
      )
    : undefined;
  if (command.assessmentId && !current) return { ok: false, error: E.NOT_FOUND };
  if ((current?.revision ?? 0) !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  if (
    !command.title.trim() ||
    !command.questionRevisionIds.length ||
    new Set(command.questionRevisionIds).size !== command.questionRevisionIds.length
  )
    return { ok: false, error: E.REQUIRED };
  const entries = command.questionRevisionIds.map((id) => resolveQuestionRevision(model, id));
  if (
    entries.some(
      (item) =>
        !item ||
        // An exam is filed in one bank but may use any question its author can write.
        !model.questionBanks.some(
          (from) =>
            from.id === item.question.bankId && canWriteQuestionBank(actor.persona, from, actor.userId),
        ) ||
        validateQuestionPayload(item.revision.payload) !== null,
    )
  )
    return { ok: false, error: E.REQUIRED };
  // Points set question by question are kept as they are; only a bare total is split.
  const allocation = command.questionPoints
    ? command.questionPoints.length === entries.length &&
      command.questionPoints.every((points) => (scoreUnits(points) ?? 0) > 0)
      ? command.questionPoints
      : null
    : allocateScorePoints(command.totalPoints, entries.length);
  if (!allocation) return { ok: false, error: E.REQUIRED };
  if (
    entries.some((item) => item?.revision.payload.kind === QUESTION_KINDS.ESSAY) &&
    !command.rubricLabel.trim()
  )
    return { ok: false, error: E.REQUIRED };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const id = current?.id ?? `${STANDALONE_ID_PREFIX}${model.standaloneSequence}`;
  const number = (current?.revision ?? 0) + 1,
    revisionId = `${id}:r${number}`;
  const rubrics = entries.flatMap((item, index) =>
    item?.revision.payload.kind === QUESTION_KINDS.ESSAY
      ? [
          {
            id: `${revisionId}:${item.revision.id}:rubric`,
            number: 1,
            questionRevisionId: item.revision.id,
            criteria: [
              {
                id: STANDALONE_RUBRIC_CRITERION,
                label: command.rubricLabel.trim(),
                description: item.revision.payload.rationale,
                max: allocation[index] ?? 0,
              },
            ],
          },
        ]
      : [],
  );
  const definition: StandaloneAssessment = {
    id,
    ownerId: actor.userId,
    scope: bank.scope,
    revision: number,
    revisions: [
      ...(current?.revisions ?? []),
      {
        id: revisionId,
        number,
        title: command.title.trim(),
        bankId: bank.id,
        at: actor.now,
        questionRevisionIds: [...command.questionRevisionIds],
        pointUnits: Object.fromEntries(
          command.questionRevisionIds.map((questionId, index) => [
            questionId,
            scoreUnits(allocation[index] ?? 0) ?? 0,
          ]),
        ),
        rubricIds: Object.fromEntries(rubrics.map((rubric) => [rubric.questionRevisionId, rubric.id])),
        scoringPolicy: SCORING_POLICIES.HUNDREDTHS,
      },
    ],
  };
  return {
    ok: true,
    model: {
      ...model,
      standaloneSequence: model.standaloneSequence + (current ? 0 : 1),
      standaloneAssessments: current
        ? model.standaloneAssessments.map((item) => (item === current ? definition : item))
        : [...model.standaloneAssessments, definition],
      gradingRubrics: [...model.gradingRubrics, ...rubrics],
      questionBank: model.questionBank.map((question) => ({
        ...question,
        revisions: question.revisions.map((revision) =>
          command.questionRevisionIds.includes(revision.id) ? { ...revision, sealed: true } : revision,
        ),
      })),
    },
  };
}
