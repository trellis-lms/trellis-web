import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { CLASS_INVITATION_STATES } from "@/entities/instructor/groups/teachingGroups.constants";
import { PARTICIPATION } from "@/entities/instructor/sessions/assessmentSession.constants";
import {
  SUBMITTED_STATUSES,
  participantAttempt,
  participantResult,
  participationStatus,
  sessionMaximum,
  sessionProgress,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { isLiveRound, type RoundSummary } from "../../assessments/catalog/examCatalog.utils";

/** Scores are compared across papers of different totals, so they are shown on the 10-point scale teachers use. */
export const GRADE_SCALE = 10;

export type MemberInsight = {
  id: string;
  name: string;
  assigned: number;
  submitted: number;
  pending: number;
  /** Mean share of the maximum over graded papers, 0..1; null before the first graded paper. */
  share: number | null;
  lastSubmittedAt: string | null;
};

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const latest = (values: (string | null)[]) =>
  values.reduce<string | null>((best, value) => (value && (!best || value > best) ? value : best), null);

/** What a class has done: its rounds, every member's record, and the figures a teacher scans first. */
export function classInsights(model: InstructorModel, group: TeachingCohort, now: string) {
  const sessions = model.assessmentSessions.filter((session) =>
    session.participants.some((p) => p.cohortId === group.id),
  );
  const rounds: RoundSummary[] = sessions.map((session) => ({
    session,
    progress: sessionProgress(model, session),
  }));
  const members: MemberInsight[] = group.members.map((member) => {
    const records = sessions.flatMap((session) => {
      const p = session.participants.find((row) => row.cohortId === group.id && row.userId === member.id);
      if (!p) return [];
      const status = participationStatus(model, session, p);
      const done = SUBMITTED_STATUSES.has(status);
      const result = done && status !== PARTICIPATION.PENDING ? participantResult(model, session, p) : null;
      const maximum = sessionMaximum(model, session);
      return [
        {
          done,
          pending: status === PARTICIPATION.PENDING,
          share: result && maximum > 0 ? result.score / maximum : null,
          at: done ? (participantAttempt(model, session, p)?.submittedAt ?? null) : null,
        },
      ];
    });
    return {
      id: member.id,
      name: member.name,
      assigned: records.length,
      submitted: records.filter((r) => r.done).length,
      pending: records.filter((r) => r.pending).length,
      share: mean(records.flatMap((r) => (r.share === null ? [] : [r.share]))),
      lastSubmittedAt: latest(records.map((r) => r.at)),
    };
  });
  const assigned = members.reduce((sum, m) => sum + m.assigned, 0);
  const submitted = members.reduce((sum, m) => sum + m.submitted, 0);
  return {
    rounds,
    members,
    live: rounds.filter((r) => isLiveRound(r.session)).length,
    pending: members.reduce((sum, m) => sum + m.pending, 0),
    submissionRate: assigned ? submitted / assigned : null,
    share: mean(members.flatMap((m) => (m.share === null ? [] : [m.share]))),
    lastActivity: latest(members.map((m) => m.lastSubmittedAt)),
    openInvites: group.personal.invitations.filter(
      (invite) => invite.state === CLASS_INVITATION_STATES.PENDING && invite.expiresAt > now,
    ).length,
  };
}
export type ClassInsights = ReturnType<typeof classInsights>;
