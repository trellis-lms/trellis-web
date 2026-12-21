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
import { FINISHED_STATUSES } from "@/entities/instructor/videoLessons/videoLessons.constants";
import {
  assignedLesson,
  assignmentsForCohort,
  assignmentStandings,
} from "@/entities/instructor/videoLessons/videoLessons.selectors";
import { isLiveRound, type RoundSummary } from "../../assessments/catalog/examCatalog.utils";

export type MemberInsight = {
  id: string;
  name: string;
  assigned: number;
  submitted: number;
  pending: number;
  videosAssigned: number;
  videosDone: number;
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
  const videoRows = assignmentsForCohort(model, group.id).flatMap((assignment) => {
    const lesson = assignedLesson(model, assignment);
    // An assignment that has not opened yet asks for nothing, as an exam round does before it is given.
    return lesson && assignment.opensAt <= now ? assignmentStandings(model, assignment, lesson, now) : [];
  });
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
    const videos = videoRows.filter((row) => row.learner.id === member.id);
    return {
      id: member.id,
      name: member.name,
      assigned: records.length,
      submitted: records.filter((r) => r.done).length,
      pending: records.filter((r) => r.pending).length,
      videosAssigned: videos.length,
      videosDone: videos.filter((row) => FINISHED_STATUSES.has(row.status)).length,
      share: mean(records.flatMap((r) => (r.share === null ? [] : [r.share]))),
      lastSubmittedAt: latest(records.map((r) => r.at)),
    };
  });
  const assigned = members.reduce((sum, m) => sum + m.assigned, 0);
  const submitted = members.reduce((sum, m) => sum + m.submitted, 0);
  const videosAssigned = members.reduce((sum, m) => sum + m.videosAssigned, 0);
  const videosDone = members.reduce((sum, m) => sum + m.videosDone, 0);
  return {
    rounds,
    members,
    live: rounds.filter((r) => isLiveRound(r.session)).length,
    pending: members.reduce((sum, m) => sum + m.pending, 0),
    submissionRate: assigned ? submitted / assigned : null,
    videoRate: videosAssigned ? videosDone / videosAssigned : null,
    share: mean(members.flatMap((m) => (m.share === null ? [] : [m.share]))),
    lastActivity: latest([
      ...members.map((m) => m.lastSubmittedAt),
      ...videoRows.map((row) => row.finishedAt ?? row.progress?.updatedAt ?? null),
    ]),
    openInvites: group.personal.invitations.filter(
      (invite) => invite.state === CLASS_INVITATION_STATES.PENDING && invite.expiresAt > now,
    ).length,
  };
}
export type ClassInsights = ReturnType<typeof classInsights>;
