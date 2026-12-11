import { validateWorkbook } from "./workbook.validation";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { sumScorePoints, scoreUnits } from "../assessment/scoring";
import {
  defaultSessionSettings,
  sessionModePreset,
} from "@/entities/instructor/sessions/assessmentSession.defaults";
import {
  SESSION_MODES,
  SESSION_STATES,
  SESSION_ACTIONS,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { applySessionCommand } from "@/entities/instructor/sessions/assessmentSession.preview";
import { applyAssessmentRuntime } from "../assessment/assessmentRuntime.preview";
import { RUNTIME_ACTIONS } from "../assessment/assessmentRuntime.constants";
import {
  WORKBOOK_ACTIONS as A,
  WORKBOOK_ERRORS as E,
  WORKBOOK_IDS as I,
  WORKBOOK_LIMITS as L,
} from "./workbook.constants";
import { activeShareRevision } from "../studyPacks/studyPack.selectors";
import { workbookQuestionBlocks, workbookRevision, workbookReadable } from "./workbook.sources";
import type {
  WorkbookCommand,
  WorkbookInput,
  WorkbookResult,
  WorkbookAssessmentSource,
} from "./workbook.types";
export function applyWorkbook(
  model: InstructorModel,
  command: WorkbookCommand,
  input: WorkbookInput,
): WorkbookResult {
  const actor = input.actor;
  const fail = (error: (typeof E)[keyof typeof E]): WorkbookResult => ({
    model,
    outcome: { ok: false, error },
  });
  if (!actor.available || actor.guest || !actor.userId || !Number.isFinite(Date.parse(actor.now)))
    return fail(E.ACCESS);
  if (actor.outcome !== "success") return fail(actor.outcome === "conflict" ? E.STALE : E.STATE);
  if (command.kind === A.RUBRIC) {
    const entry = resolveQuestionRevision(model, command.questionRevisionId),
      bank = entry && model.questionBanks.find((b) => b.id === entry.question.bankId);
    if (
      !entry ||
      !bank ||
      !canWriteQuestionBank(actor.persona, bank, actor.userId) ||
      entry.revision.payload.kind !== QUESTION_KINDS.ESSAY
    )
      return fail(E.ACCESS);
    const criteria = command.criteria;
    if (
      !criteria.length ||
      criteria.length > L.CRITERIA ||
      new Set(criteria.map((c) => c.id)).size !== criteria.length ||
      criteria.some(
        (c) =>
          !c.id.trim() ||
          !c.label.trim() ||
          c.label.length > L.LABEL ||
          c.description.length > L.NOTE ||
          scoreUnits(c.max) === null ||
          c.max <= 0,
      ) ||
      sumScorePoints(criteria.map((c) => c.max)) !== entry.revision.payload.points
    )
      return fail(E.RUBRIC);
    const number =
      model.gradingRubrics.filter((r) => r.questionRevisionId === command.questionRevisionId).length + 1;
    const id = `${I.RUBRIC}${command.questionRevisionId}:${number}`;
    return {
      model: {
        ...model,
        gradingRubrics: [
          ...model.gradingRubrics,
          { id, number, questionRevisionId: command.questionRevisionId, criteria: structuredClone(criteria) },
        ],
      },
      outcome: { ok: true, rubricId: id },
    };
  }
  if (command.kind === A.PRACTICE || command.kind === A.ASSIGN) {
    const entry = workbookRevision(model, command.workbookId, command.revisionId);
    const shared =
      command.kind === A.PRACTICE && command.token ? activeShareRevision(model, command.token) : null;
    if (
      !entry ||
      !workbookReadable(model, command.workbookId, command.revisionId, actor.userId, shared?.share.id)
    )
      return fail(E.ACCESS);
    const source: WorkbookAssessmentSource = {
      kind: "workbook",
      assessmentId: `${entry.revision.id}:assessment`,
      workbookId: entry.workbook.id,
      revisionId: entry.revision.id,
    };
    if (command.kind === A.ASSIGN) {
      if (entry.workbook.ownerId !== actor.userId || command.settings.mode !== SESSION_MODES.HOMEWORK)
        return fail(E.ACCESS);
      const created = applySessionCommand(
        model,
        {
          kind: SESSION_ACTIONS.CREATE,
          source,
          classId: command.classId,
          settings: command.settings,
          sessionId: "",
          expectedRevision: 0,
          reason: "Workbook homework",
          confirmed: true,
        },
        { ...actor, displayName: actor.name },
      );
      if (!created.ok) return fail(E.SOURCE);
      const session = created.model.assessmentSessions.at(-1);
      if (!session) return fail(E.STATE);
      const opened = applySessionCommand(
        created.model,
        {
          kind: SESSION_ACTIONS.OPEN,
          sessionId: session.id,
          expectedRevision: session.revision,
          reason: "Workbook homework",
          confirmed: true,
        },
        { ...actor, displayName: actor.name },
      );
      return opened.ok
        ? { model: opened.model, outcome: { ok: true, sessionId: session.id } }
        : fail(E.SOURCE);
    }
    source.practiceOwnerId = actor.userId;
    source.shareId = shared?.share.id;
    const id = `${I.SESSION}${entry.revision.id}:${actor.userId}`;
    let session = model.assessmentSessions.find((s) => s.id === id),
      next = model;
    if (!session) {
      session = {
        id,
        source,
        assessmentId: source.assessmentId,
        revision: 1,
        policyRevision: 1,
        state: SESSION_STATES.OPEN,
        publishedAt: actor.now,
        settings: {
          ...defaultSessionSettings(entry.revision.title),
          ...sessionModePreset(SESSION_MODES.PRACTICE),
          maxAttempts: null,
        },
        participants: [
          {
            learnerId: actor.userId,
            userId: actor.userId,
            name: actor.name,
            cohortId: "",
            restricted: false,
            invalidated: false,
            started: false,
            attemptId: null,
            attemptIds: [],
            alias: "",
            aliasHistory: [],
          },
        ],
        releases: [],
        receipts: [],
      };
      next = { ...model, assessmentSessions: [...model.assessmentSessions, session] };
    }
    const started = applyAssessmentRuntime(
      next,
      { kind: RUNTIME_ACTIONS.START, sessionId: id, expectedSessionRevision: session.revision },
      actor,
    );
    return started.ok ? { model: started.model, outcome: { ok: true, sessionId: id } } : fail(E.STATE);
  }
  const workbook = model.workbooks.find((w) => w.id === command.workbookId);
  if ((workbook && workbook.ownerId !== actor.userId) || (!workbook && command.workbookId !== null))
    return fail(E.ACCESS);
  if ((workbook?.revision ?? 0) !== command.expectedRevision) return fail(E.STALE);
  if (command.kind === A.SAVE) {
    if (workbook?.archived) return fail(E.STATE);
    const invalid = validateWorkbook(model, command.draft, input, false);
    if (invalid) return { model, outcome: { ok: false, ...invalid } };
    const id = workbook?.id ?? `${I.WORKBOOK}${model.contentNamespace}:${model.workbooks.length + 1}`;
    const next = {
      id,
      ownerId: actor.userId,
      revision: (workbook?.revision ?? 0) + 1,
      archived: false,
      draft: structuredClone(command.draft),
      versions: workbook?.versions ?? [],
    };
    return {
      model: {
        ...model,
        workbooks: workbook
          ? model.workbooks.map((w) => (w === workbook ? next : w))
          : [...model.workbooks, next],
      },
      outcome: { ok: true, workbookId: id },
    };
  }
  if (!workbook || workbook.archived) return fail(E.STATE);
  if (command.kind === A.PUBLISH) {
    const invalid = validateWorkbook(model, workbook.draft, input, true);
    if (invalid) return { model, outcome: { ok: false, ...invalid } };
  }
  const version = {
    ...structuredClone(workbook.draft),
    id: `${workbook.id}:v${workbook.versions.length + 1}`,
    number: workbook.versions.length + 1,
    at: actor.now,
  };
  return {
    model: {
      ...model,
      packShares:
        command.kind === A.ARCHIVE
          ? model.packShares.map((share) =>
              model.studyPacks.some(
                (p) =>
                  p.id === share.packId &&
                  p.versions.some(
                    (v) =>
                      v.id === share.revisionId &&
                      v.items.some((i) => i.kind === "workbook" && i.workbookId === workbook.id),
                  ),
              )
                ? { ...share, revoked: true }
                : share,
            )
          : model.packShares,
      questionBank:
        command.kind === A.PUBLISH
          ? model.questionBank.map((q) => ({
              ...q,
              revisions: q.revisions.map((r) =>
                workbookQuestionBlocks(workbook.draft).some((b) => b.revisionId === r.id)
                  ? { ...r, sealed: true }
                  : r,
              ),
            }))
          : model.questionBank,
      workbooks: model.workbooks.map((w) =>
        w === workbook
          ? {
              ...w,
              revision: w.revision + 1,
              archived: command.kind === A.ARCHIVE,
              versions: command.kind === A.PUBLISH ? [...w.versions, version] : w.versions,
            }
          : w,
      ),
    },
    outcome: { ok: true, workbookId: workbook.id },
  };
}
