import {
  MATERIAL_STATES,
  MATERIAL_SCANS,
  MATERIAL_LICENSES,
} from "@/entities/instructor/materials/material.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { LearningDocument } from "@/entities/instructor/materials/material.types";
import {
  PACK_RESOURCE_ACTIONS as A,
  PACK_RESOURCE_KINDS as K,
  PACK_LICENSES,
  PACK_ERRORS as E,
  PACK_LIMITS as L,
  PACK_IDS,
  PACK_TEXT_MIME,
} from "./studyPack.constants";
import type { PackResourceCommand, PackActor, PackResult } from "./studyPack.types";
import { safePackUrl } from "./studyPack.sources";
export function applyPackResource(
  model: InstructorModel,
  command: PackResourceCommand,
  actor: PackActor,
): PackResult {
  if (!actor.available || actor.guest || !actor.userId || !Number.isFinite(Date.parse(actor.now)))
    return { ok: false, error: E.ACCESS };
  const current = command.resourceId
    ? model.learningDocuments.find((d) => d.id === command.resourceId && d.context?.ownerId === actor.userId)
    : undefined;
  if (command.resourceId && !current) return { ok: false, error: E.ACCESS };
  if ((current?.revision ?? 0) !== command.expectedRevision) return { ok: false, error: E.STALE };
  if (command.kind !== A.SAVE) {
    if (!current?.context) return { ok: false, error: E.ACCESS };
    const context = current.context;
    return {
      ok: true,
      model: {
        ...model,
        learningDocuments: model.learningDocuments.map((d) =>
          d === current
            ? {
                ...d,
                revision: d.revision + 1,
                context: { ...context, withdrawn: command.kind === A.WITHDRAW },
              }
            : d,
        ),
      },
    };
  }
  const value = command.resource;
  const bytes = new TextEncoder().encode(value.kind === K.LINK ? value.url : value.body).byteLength;
  if (!command.rightsConfirmed || !Object.values(PACK_LICENSES).includes(value.license))
    return { ok: false, error: E.RIGHTS };
  if (
    !command.name.trim() ||
    command.name.length > L.TITLE ||
    !Object.values(K).includes(value.kind) ||
    bytes !== value.sizeBytes ||
    bytes <= 0 ||
    bytes > L.RESOURCE_BYTES ||
    !/^sha256:[a-f0-9]{64}$/.test(value.checksum) ||
    (value.kind === K.NOTE && value.body.length > L.RESOURCE_TEXT) ||
    (value.kind === K.LINK && !safePackUrl(value.url))
  )
    return { ok: false, error: E.FILE };
  const existingBytes = new Map(
    model.learningDocuments
      .filter((d) => d.context?.ownerId === actor.userId)
      .flatMap((d) => d.context?.versions.map((v) => [v.checksum, v.sizeBytes] as const) ?? []),
  );
  if (
    !existingBytes.has(value.checksum) &&
    [...existingBytes.values()].reduce((n, v) => n + v, 0) + bytes > L.ACCOUNT_BYTES
  )
    return { ok: false, error: E.QUOTA };
  const version = (current?.version ?? 0) + 1;
  const document: LearningDocument = {
    id:
      current?.id ??
      `${PACK_IDS.RESOURCE}${model.contentNamespace ? `${model.contentNamespace}:` : ""}${model.learningDocuments.length + 1}`,
    sourceId:
      current?.sourceId ??
      `${PACK_IDS.RESOURCE}${model.contentNamespace ? `${model.contentNamespace}:` : ""}${model.learningDocuments.length + 1}`,
    fileName: command.name.trim(),
    version,
    mime: PACK_TEXT_MIME,
    sizeBytes: bytes,
    checksum: value.checksum,
    provenance: "Owner-provided plain text",
    license: MATERIAL_LICENSES.PERMITTED,
    scan: MATERIAL_SCANS.CLEAN,
    state: MATERIAL_STATES.APPROVED,
    revision: (current?.revision ?? 0) + 1,
    uploadedBy: actor.userId,
    published: false,
    history: [
      ...(current?.history ?? []),
      { actor: actor.userId, at: actor.now, action: command.kind, reason: "Owner confirmed sharing rights" },
    ],
    context: {
      kind: "personal",
      ownerId: actor.userId,
      withdrawn: false,
      versions: [
        ...(current?.context?.versions ?? []),
        { ...value, name: command.name.trim(), version, at: actor.now },
      ],
    },
  };
  return {
    ok: true,
    model: {
      ...model,
      learningDocuments: current
        ? model.learningDocuments.map((d) => (d === current ? document : d))
        : [...model.learningDocuments, document],
    },
  };
}
