import { workbookDependencies, workbookRevision } from "../workbooks/workbook.sources";
import { decodeWorkbookPublications, type WorkbookPublication } from "../workbooks/workbook.transport";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { AuthoredQuestion } from "@/entities/instructor/questions/questionAuthoring.types";
import type { LearningDocument } from "@/entities/instructor/materials/material.types";
import { record, strings } from "../contentImport/contentImport.json";
import { parseContentImport } from "../contentImport/contentImport.parser";
import { IMPORT_FORMATS } from "../contentImport/contentImport.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { INSTRUCTOR_SCOPES } from "@/entities/instructor/model/instructor.constants";
import {
  MATERIAL_STATES,
  MATERIAL_SCANS,
  MATERIAL_LICENSES,
} from "@/entities/instructor/materials/material.constants";
import {
  PACK_IDS,
  PACK_STORAGE,
  PACK_ITEM_KINDS as K,
  PACK_LICENSES,
  PACK_RESOURCE_KINDS,
  PACK_TEXT_MIME,
  PACK_LIMITS,
} from "./studyPack.constants";
import { activeShareRevision } from "./studyPack.selectors";
import { resolvePackItem } from "./studyPack.sources";
import type {
  PackSources,
  PackItem,
  PackRevision,
  PackShare,
  PersonalResourceRevision,
  GuestClaim,
} from "./studyPack.types";
export type PackEnvelope = {
  workbooks?: WorkbookPublication[];
  version: number;
  token: string;
  revoked: boolean;
  packId: string;
  shareId: string;
  revision: PackRevision;
  license: PackShare["license"];
  allowCopy: boolean;
  questions: string;
  questionRefs: { revisionId: string; questionId: string; bankId: string }[];
  resources: LearningDocument[];
  recall: { id: string; revision: number; term: string; example: string }[];
};
/** Shared versions extend the same resource record; opening another pack must retain earlier references. */
function mergeSharedResources(current: LearningDocument[], incoming: LearningDocument[]) {
  const merged = [...current];
  for (const source of incoming) {
    const index = merged.findIndex((d) => d.id === source.id),
      existing = merged[index];
    if (!existing) {
      merged.push(source);
      continue;
    }
    if (!existing.context || existing.context.ownerId !== PACK_IDS.PUBLIC_OWNER || !source.context) continue;
    const latest = source.revision >= existing.revision ? source : existing;
    const versions = new Map(existing.context.versions.map((v) => [v.version, v]));
    for (const v of source.context.versions) versions.set(v.version, v);
    const context = latest.context;
    if (!context) continue;
    merged[index] = {
      ...latest,
      context: { ...context, versions: [...versions.values()].sort((a, b) => a.version - b.version) },
    };
  }
  return merged;
}
/** Only explicitly published projections cross the anonymous boundary; no attempts or native profile data. */
export function exportPackShare(
  model: InstructorModel,
  token: string,
  sources: PackSources,
): PackEnvelope | null {
  const access = activeShareRevision(model, token);
  if (!access) return null;
  const questionRefs: PackEnvelope["questionRefs"] = [];
  const resources: LearningDocument[] = [],
    recall: PackEnvelope["recall"] = [];
  const workbooks: WorkbookPublication[] = access.revision.items.flatMap((i) => {
    if (i.kind !== K.WORKBOOK) return [];
    const entry = workbookRevision(model, i.workbookId, i.revisionId);
    if (!entry) return [];
    const version = {
      ...structuredClone(entry.revision),
      blocks: entry.revision.blocks.map((b) =>
        b.kind === "recall" ? { ...b, ownerId: PACK_IDS.PUBLIC_OWNER } : structuredClone(b),
      ),
    };
    const rubricIds = new Set(
      version.blocks.flatMap((b) => ("rubricId" in b && b.rubricId ? [b.rubricId] : [])),
    );
    return [
      {
        workbook: {
          id: entry.workbook.id,
          ownerId: PACK_IDS.PUBLIC_OWNER,
          revision: version.number,
          archived: false,
          draft: version,
          versions: [version],
        },
        rubrics: model.gradingRubrics.filter((r) => rubricIds.has(r.id)).map((r) => structuredClone(r)),
      },
    ];
  });
  const dependencies = access.revision.items.flatMap((i) =>
    i.kind === K.WORKBOOK
      ? workbookDependencies(
          workbookRevision(model, i.workbookId, i.revisionId)?.revision ?? {
            id: "",
            number: 0,
            at: "",
            title: "",
            subject: "",
            description: "",
            bankId: "",
            blocks: [],
          },
        )
      : [i],
  );
  const unique = dependencies.filter(
    (i, index) => dependencies.findIndex((other) => JSON.stringify(other) === JSON.stringify(i)) === index,
  );
  const questions = unique.flatMap((item) => {
    const entry = resolvePackItem(model, item, sources);
    if (item.kind === K.RESOURCE && !entry) {
      const unavailable = model.learningDocuments.find((d) => d.id === item.resourceId);
      const version = unavailable?.context?.versions.find((v) => v.version === item.version);
      if (unavailable?.context && version)
        resources.push({
          ...structuredClone(unavailable),
          uploadedBy: PACK_IDS.PUBLIC_OWNER,
          history: [],
          context: {
            kind: "personal",
            ownerId: PACK_IDS.PUBLIC_OWNER,
            withdrawn: true,
            versions: [{ ...version, body: "", url: "", sizeBytes: 0 }],
          },
        });
    }
    if (entry?.kind === K.RESOURCE)
      resources.push({
        ...structuredClone(entry.resource),
        uploadedBy: PACK_IDS.PUBLIC_OWNER,
        history: [],
        context: entry.resource.context
          ? { ...entry.resource.context, ownerId: PACK_IDS.PUBLIC_OWNER, versions: [entry.version] }
          : undefined,
      });
    if (entry?.kind === K.RECALL && item.kind === K.RECALL)
      recall.push({
        id: item.itemId,
        revision: item.revision,
        term: entry.entry.term,
        example: entry.entry.example,
      });
    if (entry?.kind !== K.QUESTION) return [];
    questionRefs.push({
      revisionId: entry.question.id,
      questionId: entry.questionId,
      bankId: entry.bankId ?? "",
    });
    const p = entry.question.payload;
    return [
      {
        localId: entry.question.id,
        kind: p.kind,
        prompt: p.prompt,
        points: p.points,
        subject: p.subject ?? access.revision.subject,
        topic: p.topic,
        contentLanguage: p.contentLanguage,
        difficulty: p.difficulty,
        passage: p.passage,
        options: p.options,
        answer:
          p.kind === QUESTION_KINDS.MULTI_CHOICE
            ? p.correctOptionIds
            : p.kind === QUESTION_KINDS.SHORT_ANSWER
              ? p.acceptedAnswers
              : p.kind === QUESTION_KINDS.ESSAY ||
                  p.kind === QUESTION_KINDS.MATCHING ||
                  p.kind === QUESTION_KINDS.ORDERING
                ? undefined
                : [p.correctOptionId],
        ...(p.matching ? { matching: structuredClone(p.matching) } : {}),
        ...(p.ordering ? { ordering: structuredClone(p.ordering) } : {}),
        manualGrading: p.manualGrading,
        explanation: p.rationale,
      },
    ];
  });
  return {
    version: PACK_STORAGE.VERSION,
    token,
    revoked: false,
    packId: access.pack.id,
    shareId: access.share.id,
    revision: {
      ...structuredClone(access.revision),
      items: access.revision.items.map((item) =>
        item.kind === K.RECALL ? { ...item, ownerId: PACK_IDS.PUBLIC_OWNER } : item,
      ),
    },
    license: access.share.license,
    allowCopy: access.share.allowCopy,
    questions: JSON.stringify({ schemaVersion: 1, questions }),
    questionRefs,
    workbooks,
    resources: mergeSharedResources([], resources),
    recall,
  };
}
function parseItem(value: unknown): PackItem | null {
  if (!record(value)) return null;
  if (
    value.kind === K.WORKBOOK &&
    typeof value.workbookId === "string" &&
    typeof value.revisionId === "string"
  )
    return { kind: K.WORKBOOK, workbookId: value.workbookId, revisionId: value.revisionId };
  if (value.kind === K.QUESTION && typeof value.revisionId === "string")
    return { kind: K.QUESTION, revisionId: value.revisionId };
  if (
    value.kind === K.RESOURCE &&
    typeof value.resourceId === "string" &&
    typeof value.version === "number" &&
    Number.isInteger(value.version)
  )
    return { kind: K.RESOURCE, resourceId: value.resourceId, version: value.version };
  if (value.kind === K.RECALL && typeof value.itemId === "string" && typeof value.revision === "number")
    return { kind: K.RECALL, itemId: value.itemId, revision: value.revision, ownerId: PACK_IDS.PUBLIC_OWNER };
  return null;
}
export function decodePackEnvelope(json: string): PackEnvelope | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (
    !record(raw) ||
    raw.version !== PACK_STORAGE.VERSION ||
    typeof raw.token !== "string" ||
    typeof raw.packId !== "string" ||
    typeof raw.shareId !== "string" ||
    typeof raw.revoked !== "boolean" ||
    typeof raw.allowCopy !== "boolean" ||
    typeof raw.questions !== "string" ||
    !record(raw.revision)
  )
    return null;
  const license = Object.values(PACK_LICENSES).find((v) => v === raw.license),
    r = raw.revision;
  if (
    !license ||
    typeof r.id !== "string" ||
    typeof r.number !== "number" ||
    typeof r.at !== "string" ||
    typeof r.title !== "string" ||
    typeof r.subject !== "string" ||
    typeof r.description !== "string" ||
    typeof r.publicAlias !== "string" ||
    !strings(r.topics) ||
    !Array.isArray(r.items) ||
    r.items.length > PACK_LIMITS.ITEMS
  )
    return null;
  const workbooks = decodeWorkbookPublications(raw.workbooks);
  if (!workbooks) return null;
  const items = r.items.map(parseItem);
  if (items.some((i) => !i)) return null;
  const questionRefs: PackEnvelope["questionRefs"] = [];
  if (!Array.isArray(raw.questionRefs)) return null;
  for (const ref of raw.questionRefs) {
    if (
      !record(ref) ||
      typeof ref.revisionId !== "string" ||
      typeof ref.questionId !== "string" ||
      typeof ref.bankId !== "string"
    )
      return null;
    questionRefs.push({ revisionId: ref.revisionId, questionId: ref.questionId, bankId: ref.bankId });
  }
  const resources: LearningDocument[] = [];
  if (!Array.isArray(raw.resources) || !Array.isArray(raw.recall)) return null;
  for (const d of raw.resources) {
    if (
      !record(d) ||
      typeof d.id !== "string" ||
      typeof d.fileName !== "string" ||
      typeof d.revision !== "number" ||
      !record(d.context) ||
      !Array.isArray(d.context.versions)
    )
      return null;
    const versions: PersonalResourceRevision[] = [];
    for (const v of d.context.versions) {
      if (
        !record(v) ||
        typeof v.version !== "number" ||
        typeof v.body !== "string" ||
        typeof v.url !== "string" ||
        typeof v.checksum !== "string" ||
        typeof v.sizeBytes !== "number" ||
        v.sizeBytes > PACK_LIMITS.RESOURCE_BYTES ||
        typeof v.allowCopy !== "boolean" ||
        typeof v.at !== "string"
      )
        return null;
      const kind = Object.values(PACK_RESOURCE_KINDS).find((k) => k === v.kind),
        sourceLicense = Object.values(PACK_LICENSES).find((l) => l === v.license);
      if (!kind || !sourceLicense) return null;
      versions.push({
        name: typeof v.name === "string" ? v.name : d.fileName,
        version: v.version,
        body: v.body,
        url: v.url,
        checksum: v.checksum,
        sizeBytes: v.sizeBytes,
        allowCopy: v.allowCopy,
        at: v.at,
        kind,
        license: sourceLicense,
      });
    }
    const latest = versions.at(-1);
    if (!latest) return null;
    resources.push({
      id: d.id,
      sourceId: d.id,
      fileName: d.fileName,
      version: latest.version,
      mime: PACK_TEXT_MIME,
      checksum: latest.checksum,
      sizeBytes: latest.sizeBytes,
      provenance: "Permitted shared source",
      license: MATERIAL_LICENSES.PERMITTED,
      scan: MATERIAL_SCANS.CLEAN,
      state: MATERIAL_STATES.APPROVED,
      revision: d.revision,
      uploadedBy: PACK_IDS.PUBLIC_OWNER,
      published: true,
      history: [],
      context: {
        kind: "personal",
        ownerId: PACK_IDS.PUBLIC_OWNER,
        withdrawn: d.context.withdrawn === true,
        versions,
      },
    });
  }
  const recall: PackEnvelope["recall"] = [];
  for (const e of raw.recall) {
    if (
      !record(e) ||
      typeof e.id !== "string" ||
      typeof e.revision !== "number" ||
      typeof e.term !== "string" ||
      typeof e.example !== "string"
    )
      return null;
    recall.push({ id: e.id, revision: e.revision, term: e.term, example: e.example });
  }
  return {
    version: PACK_STORAGE.VERSION,
    token: raw.token,
    revoked: raw.revoked,
    packId: raw.packId,
    shareId: raw.shareId,
    license,
    allowCopy: raw.allowCopy,
    questions: raw.questions,
    questionRefs,
    workbooks,
    resources: mergeSharedResources([], resources),
    recall,
    revision: {
      id: r.id,
      number: r.number,
      at: r.at,
      title: r.title,
      subject: r.subject,
      description: r.description,
      publicAlias: r.publicAlias,
      topics: strings(r.topics) ?? [],
      items: items.filter((i) => i !== null),
    },
  };
}
export function hydratePackShare(model: InstructorModel, envelope: PackEnvelope): InstructorModel | null {
  if (envelope.revoked) return null;
  const parsed =
    envelope.questionRefs.length > 0
      ? parseContentImport(
          { source: envelope.questions, format: IMPORT_FORMATS.JSON, repairs: {} },
          envelope.revision.subject,
        )
      : { rows: [], issues: [] };
  if (parsed.issues.length || parsed.rows.some((r) => r.issues.length)) return null;
  const questions: AuthoredQuestion[] = [];
  for (const r of parsed.rows) {
    const ref = envelope.questionRefs.find((q) => q.revisionId === r.localId);
    if (!r.payload || !ref) return null;
    questions.push({
      id: ref.questionId,
      bankId: ref.bankId,
      courseSlug: null,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          id: r.localId,
          number: 1,
          sealed: true,
          author: envelope.revision.publicAlias,
          at: envelope.revision.at,
          summary: "Published shared revision",
          payload: r.payload,
        },
      ],
    });
  }
  const banks = [
    ...new Set([
      ...questions.map((q) => q.bankId).filter((id) => id !== undefined),
      ...(envelope.workbooks ?? []).flatMap((entry) => entry.workbook.versions.map((v) => v.bankId)),
    ]),
  ]
    .filter((id) => !model.questionBanks.some((b) => b.id === id))
    .map((id) => ({
      id,
      ownerId: PACK_IDS.PUBLIC_OWNER,
      scope: INSTRUCTOR_SCOPES.PERSONAL,
      name: envelope.revision.subject,
      subject: envelope.revision.subject,
      archived: true,
      writerIds: [],
      revision: 1,
    }));
  const questionBank = [...model.questionBank];
  for (const incoming of questions) {
    const index = questionBank.findIndex((q) => q.id === incoming.id),
      current = questionBank[index];
    if (!current) questionBank.push(incoming);
    else if (!current.revisions.some((r) => r.id === incoming.revisions[0]?.id))
      questionBank[index] = { ...current, revisions: [...current.revisions, ...incoming.revisions] };
  }
  const existing = model.studyPacks.find((p) => p.id === envelope.packId);
  const nativeOwner = existing && existing.ownerId !== PACK_IDS.PUBLIC_OWNER;
  const revision = envelope.revision;
  return {
    ...model,
    studyPacks: nativeOwner
      ? model.studyPacks
      : [
          ...model.studyPacks.filter((p) => p.id !== envelope.packId),
          {
            id: envelope.packId,
            ownerId: PACK_IDS.PUBLIC_OWNER,
            revision: revision.number,
            archived: false,
            draft: structuredClone(revision),
            versions: [...(existing?.versions.filter((v) => v.id !== revision.id) ?? []), revision],
          },
        ],
    packShares: [
      ...model.packShares.filter((s) => s.id !== envelope.shareId),
      {
        id: envelope.shareId,
        token: envelope.token,
        packId: envelope.packId,
        revisionId: revision.id,
        allowCopy: envelope.allowCopy,
        license: envelope.license,
        revoked: false,
        at: revision.at,
      },
    ],
    questionBanks: [...model.questionBanks, ...banks],
    questionBank,
    workbooks: (envelope.workbooks ?? []).reduce((all, entry) => {
      const existing = all.find((w) => w.id === entry.workbook.id);
      if (existing && existing.ownerId !== PACK_IDS.PUBLIC_OWNER) return all;
      return [
        ...all.filter((w) => w.id !== entry.workbook.id),
        {
          ...entry.workbook,
          versions: [
            ...(existing?.versions.filter(
              (v) => !entry.workbook.versions.some((incoming) => incoming.id === v.id),
            ) ?? []),
            ...entry.workbook.versions,
          ],
        },
      ];
    }, model.workbooks),
    gradingRubrics: [
      ...model.gradingRubrics,
      ...(envelope.workbooks ?? [])
        .flatMap((w) => w.rubrics)
        .filter((r) => !model.gradingRubrics.some((existing) => existing.id === r.id)),
    ],
    learningDocuments: mergeSharedResources(model.learningDocuments, envelope.resources),
  };
}
export function decodeGuestClaim(json: string): GuestClaim | null {
  let v: unknown;
  try {
    v = JSON.parse(json);
  } catch {
    return null;
  }
  if (
    !record(v) ||
    typeof v.claimId !== "string" ||
    typeof v.token !== "string" ||
    typeof v.revisionId !== "string" ||
    !Array.isArray(v.responses) ||
    v.responses.length > PACK_LIMITS.GUEST_ITEMS
  )
    return null;
  const responses = v.responses.flatMap((r) =>
    record(r) &&
    typeof r.revisionId === "string" &&
    typeof r.text === "string" &&
    (r.pairs === undefined ||
      (Array.isArray(r.pairs) &&
        r.pairs.every(
          (p: unknown) => record(p) && typeof p.leftId === "string" && typeof p.rightId === "string",
        ))) &&
    (r.orderedIds === undefined || strings(r.orderedIds)) &&
    strings(r.selectedOptionIds)
      ? [
          {
            revisionId: r.revisionId,
            text: r.text,
            selectedOptionIds: strings(r.selectedOptionIds) ?? [],
            ...(Array.isArray(r.pairs)
              ? {
                  pairs: r.pairs.flatMap((p: unknown) =>
                    record(p) && typeof p.leftId === "string" && typeof p.rightId === "string"
                      ? [{ leftId: p.leftId, rightId: p.rightId }]
                      : [],
                  ),
                }
              : {}),
            ...(strings(r.orderedIds) ? { orderedIds: strings(r.orderedIds) ?? [] } : {}),
          },
        ]
      : [],
  );
  return responses.length === v.responses.length
    ? { claimId: v.claimId, token: v.token, revisionId: v.revisionId, responses }
    : null;
}
