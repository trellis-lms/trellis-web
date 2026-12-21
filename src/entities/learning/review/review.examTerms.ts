import { INSTRUCTOR_ERRORS as E } from "@/entities/instructor/model/instructor.constants";
import type { InstructorModel, InstructorResult } from "@/entities/instructor/model/instructor.types";
import { participantReleaseProjection } from "@/entities/instructor/sessions/assessmentSession.selectors";
import { learnerIdentityIds } from "@/entities/learning/preview/learnerPreview.constants";
import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { ExamKeyTerm } from "@/entities/learning/assessment/examKeyTerms.types";
import { DEFAULT_REVIEW_LANGUAGE } from "./review.constants";
import { saveWordCard } from "./review.preview";
import { learnerCards } from "./review.selectors";
import type { ReviewSource } from "./review.types";

/** The learner's published hand-in of an exam: the page the key terms are offered on. */
export type ReleasedExamResult = { attemptId: string; submittedAt: string };

/**
 * The most recent hand-in of the exam whose result was published to the learner, or null. It is
 * decided as the result page decides it (a release exists and shows the score), so a term is never
 * offered on an exam the learner cannot see the result of. The one rule for the result block, the
 * add command and a card's source link: the learner is found by member id or by account id.
 */
export function releasedExamResult(
  model: InstructorModel,
  learnerId: string,
  assessmentId: string,
): ReleasedExamResult | null {
  const learnerIds = learnerIdentityIds(learnerId);
  let latest: ReleasedExamResult | null = null;
  for (const session of model.assessmentSessions) {
    if (session.assessmentId !== assessmentId) continue;
    const participant = session.participants.find((item) => learnerIds.includes(item.userId ?? ""));
    if (!participant) continue;
    for (const attempt of model.assessmentAttempts) {
      if (
        attempt.sessionId !== session.id ||
        !learnerIds.includes(attempt.actorId ?? "") ||
        (attempt.state ?? ATTEMPT_STATES.SUBMITTED) !== ATTEMPT_STATES.SUBMITTED
      )
        continue;
      const released = participantReleaseProjection(model, session, {
        ...participant,
        attemptId: attempt.id,
      });
      const submittedAt = attempt.submittedAt ?? attempt.startedAt ?? "";
      if (released?.score !== undefined && (!latest || submittedAt > latest.submittedAt))
        latest = { attemptId: attempt.id, submittedAt };
    }
  }
  return latest;
}

/** Where a key term sits among a card's sources: the exam and the term, so editing its example keeps it one source. */
export function examTermSource(assessmentId: string, term: ExamKeyTerm): ReviewSource {
  return {
    text: term.example ?? "",
    lessonId: null,
    assessmentId,
    keyTermId: term.id,
    cueIndex: null,
    startSeconds: null,
  };
}

export type ExamTermsView = {
  assessmentId: string;
  title: string;
  terms: ExamKeyTerm[];
  /** The terms not yet among the learner's cards. */
  pending: ExamKeyTerm[];
};

const latestTitle = (exam: StandaloneAssessment) => exam.revisions.at(-1)?.title ?? "";

/**
 * The key terms of an exam with what the learner has already added, or null when it has none. Whether
 * the learner may be shown them is the caller's question: the result page asks its own delivery, and
 * `addExamKeyTerms` asks `releasedExamResult`.
 */
export function examTermsFor(
  model: InstructorModel,
  learnerId: string,
  assessmentId: string,
): ExamTermsView | null {
  const exam = model.standaloneAssessments.find((item) => item.id === assessmentId);
  if (!exam?.keyTerms.length) return null;
  const added = new Set(
    learnerCards(model, learnerId).flatMap((card) =>
      card.sources.flatMap((source) =>
        source.assessmentId === assessmentId && source.keyTermId ? [source.keyTermId] : [],
      ),
    ),
  );
  return {
    assessmentId,
    title: latestTitle(exam),
    terms: exam.keyTerms,
    pending: exam.keyTerms.filter((term) => !added.has(term.id)),
  };
}

/**
 * Adds every key term the learner does not have yet. A term whose base form already has a card joins
 * that card as one more source (the same rule as saving a word in a video); the others make cards in
 * the exam's own deck. Not automatic: the learner asks for it, because the cards are theirs.
 */
export function addExamKeyTerms(
  model: InstructorModel,
  learnerId: string,
  assessmentId: string,
  now: string,
): InstructorResult {
  // A result the learner cannot see is "not found", never "forbidden": the exam is not theirs to know about.
  const view = releasedExamResult(model, learnerId, assessmentId)
    ? examTermsFor(model, learnerId, assessmentId)
    : null;
  if (!view) return { ok: false, error: E.NOT_FOUND };
  let next = model;
  for (const term of view.pending)
    next = saveWordCard(
      next,
      learnerId,
      {
        surface: term.word,
        meaning: term.meaning,
        language: DEFAULT_REVIEW_LANGUAGE,
        deckId: assessmentId,
        source: examTermSource(assessmentId, term),
        partOfSpeech: term.partOfSpeech,
      },
      now,
    );
  return { ok: true, model: next };
}
