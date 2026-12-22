import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
  INSTRUCTOR_SCOPES as S,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import {
  CLASS_INVITATION_STATES as I,
  PERSONAL_CLASS_ACTIONS as A,
  CLASS_INVITE_LIFETIME_DAYS,
  MILLISECONDS_PER_DAY,
  PERSONAL_CLASS_LIMITS,
} from "./teachingGroups.constants";
import { classArchiveBlockers } from "./classArchive.selectors";
import { seatInOpenRounds } from "../sessions/sessionRoster.preview";
import { nextInviteCode, normalizeInviteCode } from "./inviteCode.utils";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import type { PersonalClassCommand, TeachingCohort } from "./teachingGroups.types";

/** Reuses the teaching cohort collection; no organization or course is required for a personal class. */
export function applyPersonalClassCommand(
  model: InstructorModel,
  command: PersonalClassCommand,
  actor: InstructorActor,
): InstructorResult {
  if (actor.persona !== P.PERSONAL || !actor.userId) return { ok: false, error: E.FORBIDDEN };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  if (command.kind === A.CREATE || command.kind === A.EDIT) {
    if (
      !command.name.trim() ||
      command.name.trim().length > PERSONAL_CLASS_LIMITS.NAME ||
      command.description.length > PERSONAL_CLASS_LIMITS.DESCRIPTION
    )
      return { ok: false, error: E.REQUIRED };
  }
  if (command.kind === A.CREATE) {
    const group: TeachingCohort = {
      id: `personal-class-${model.groupSequence}`,
      name: command.name.trim(),
      scope: S.PERSONAL,
      instructorId: actor.userId,
      instructorName: actor.displayName ?? actor.userId,
      revision: 1,
      members: [],
      personal: {
        description: command.description.trim(),
        archived: false,
        formerMembers: [],
        invitations: [],
      },
    };
    return {
      ok: true,
      model: {
        ...model,
        groupSequence: model.groupSequence + 1,
        teachingCohorts: [...model.teachingCohorts, group],
      },
    };
  }
  const group = model.teachingCohorts.find(
    (item) => item.id === command.cohortId && item.scope === S.PERSONAL && item.instructorId === actor.userId,
  );
  if (!group?.personal) return { ok: false, error: E.NOT_FOUND };
  if (group.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
  // An archived class is read-only until it is restored.
  if (group.personal.archived !== (command.kind === A.RESTORE)) return { ok: false, error: E.FORBIDDEN };
  if (
    command.kind === A.ARCHIVE &&
    classArchiveBlockers(model, group.id, actor.now ?? INSTRUCTOR_NOW).isBlocked
  )
    return { ok: false, error: E.FORBIDDEN };
  let next = { ...group, revision: group.revision + 1, personal: { ...group.personal } };
  if (command.kind === A.EDIT)
    next = {
      ...next,
      name: command.name.trim(),
      personal: { ...next.personal, description: command.description.trim() },
    };
  if (command.kind === A.ARCHIVE)
    next.personal = {
      ...next.personal,
      archived: true,
      invitations: next.personal.invitations.map((invite) =>
        invite.state === I.PENDING ? { ...invite, state: I.REVOKED } : invite,
      ),
    };
  // The codes revoked on archiving stay revoked.
  if (command.kind === A.RESTORE) next.personal.archived = false;
  if (command.kind === A.INVITE) {
    const id = `${group.id}-invite-${group.personal.invitations.length + 1}`;
    const taken = new Set(
      model.teachingCohorts.flatMap((c) => c.personal?.invitations.map((i) => i.code) ?? []),
    );
    next.personal.invitations = [
      ...next.personal.invitations,
      {
        id,
        code: nextInviteCode(taken.size + 1, taken),
        expiresAt: new Date(
          Date.parse(actor.now ?? INSTRUCTOR_NOW) + CLASS_INVITE_LIFETIME_DAYS * MILLISECONDS_PER_DAY,
        ).toISOString(),
        state: I.PENDING,
        acceptedBy: null,
      },
    ];
  }
  if (command.kind === A.REVOKE_INVITE) {
    const invite = next.personal.invitations.find((item) => item.id === command.invitationId);
    if (!invite || invite.state !== I.PENDING) return { ok: false, error: E.NOT_FOUND };
    next.personal.invitations = next.personal.invitations.map((item) =>
      item === invite ? { ...item, state: I.REVOKED } : item,
    );
  }
  if (command.kind === A.REMOVE_MEMBER) {
    const member = next.members.find((item) => item.id === command.memberId);
    if (!member) return { ok: false, error: E.NOT_FOUND };
    next.members = next.members.filter((item) => item.id !== member.id);
    next.personal.formerMembers = [...next.personal.formerMembers, { ...member, removedAt: INSTRUCTOR_NOW }];
  }
  return {
    ok: true,
    model: { ...model, teachingCohorts: model.teachingCohorts.map((item) => (item === group ? next : item)) },
  };
}

export function acceptPersonalClassInvitation(
  model: InstructorModel,
  code: string,
  learner: { id: string; name: string },
  now: string,
): InstructorResult {
  const group = model.teachingCohorts.find((item) =>
    item.personal?.invitations.some((invite) => invite.code === normalizeInviteCode(code)),
  );
  const invite = group?.personal?.invitations.find((item) => item.code === normalizeInviteCode(code));
  if (
    !group?.personal ||
    !invite ||
    group.scope !== S.PERSONAL ||
    group.personal.archived ||
    group.instructorId === learner.id
  )
    return { ok: false, error: E.NOT_FOUND };
  if (
    invite.state === I.ACCEPTED &&
    invite.acceptedBy === learner.id &&
    group.members.some((member) => member.id === learner.id)
  )
    return { ok: true, model };
  if (invite.state !== I.PENDING || invite.expiresAt <= now) return { ok: false, error: E.FORBIDDEN };
  const next = {
    ...group,
    revision: group.revision + 1,
    members: group.members.some((member) => member.id === learner.id)
      ? group.members
      : [...group.members, learner],
    personal: {
      ...group.personal,
      invitations: group.personal.invitations.map((item) =>
        item === invite ? { ...item, state: I.ACCEPTED, acceptedBy: learner.id, acceptedAt: now } : item,
      ),
    },
  };
  const joined = {
    ...model,
    teachingCohorts: model.teachingCohorts.map((item) => (item === group ? next : item)),
  };
  return { ok: true, model: seatInOpenRounds(joined, group.id, learner.id, now) };
}
