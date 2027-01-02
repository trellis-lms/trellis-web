/*
 * What the sample learner did on her own two videos over the last days: twelve lines she knows, five she
 * is still learning, and the sentence cards that came from the misses and from the lines she saved.
 * The server marks typed answers, so each typed attempt carries the marking it was given.
 */
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import {
  MS_PER_DAY,
  REVIEW_ALGORITHM_VERSION,
  REVIEW_RATINGS,
  REVIEW_STATES,
} from "../review/review.constants";
import type { ReviewCard, ReviewLog, ReviewRating, ReviewState } from "../review/review.types";
import { SELF_RATINGS, type SelfRating } from "../videoStudy/videoStudy.constants";
import { findVideoFixture } from "../videoStudy/videoStudy.fixtures";
import { isSpokenIn } from "../videoStudy/videoStudy.selectors";
import { gradedResult, selfRatedResult } from "./exerciseRegistry";
import { EXERCISE_CONTEXTS, EXERCISE_KINDS } from "./videoPractice.constants";
import { recordExerciseAttempt, saveSentenceCard, sentenceCardId } from "./videoPractice.preview";
import { practiceSentenceOf } from "./videoPractice.selectors";
import type { ExerciseGrading, ExerciseKind, PracticeSentence } from "./videoPractice.types";

const VIDEOS = { SPRITE: "_cMxraX_5RE", SINTEL: "eRsGyueVLvQ" } as const;
const TRACKS = { EN: "en", ZH: "zh", ZH_TW: "zh-TW" } as const;
const TRANSLATION_TRACK = "vi";
const ANSWER_MS = 14_000;

type Marking = Pick<ExerciseGrading, "score" | "outcome">;
const RIGHT: Marking = { score: 100, outcome: "FINE" };
const shaky = (score: number): Marking => ({ score, outcome: "SHAKY" });
const missed = (score: number): Marking => ({ score, outcome: "MISSED" });

type Attempt = {
  video: string;
  track: string;
  cue: number;
  daysAgo: number;
  kind: ExerciseKind;
  /** Left out types the sentence exactly right. */
  typed?: string;
  marking?: Marking;
  rating?: SelfRating;
  inReview?: boolean;
};

const KNOWN_CUES = [2, 3, 5, 8, 9, 11, 12, 13, 15, 16, 17, 20] as const;
const sprite = (cue: number, daysAgo: number, rest: Pick<Attempt, "kind"> & Partial<Attempt>): Attempt => ({
  video: VIDEOS.SPRITE,
  track: TRACKS.EN,
  cue,
  daysAgo,
  ...rest,
});

const ATTEMPTS: readonly Attempt[] = [
  ...KNOWN_CUES.flatMap((cue, index) => [
    sprite(cue, 6 + (index % 3), { kind: EXERCISE_KINDS.DICTATION }),
    sprite(cue, 2 + (index % 3), {
      kind: index % 2 ? EXERCISE_KINDS.SHADOWING : EXERCISE_KINDS.LISTEN_REPEAT,
      rating: SELF_RATINGS.GOOD,
    }),
  ]),
  sprite(14, 8, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "we should disrupt their habit",
    marking: missed(50),
  }),
  sprite(14, 5, { kind: EXERCISE_KINDS.CLOZE, typed: "disrupted", marking: missed(0), inReview: true }),
  sprite(10, 5, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "and i bet we make fortune if we catch this things",
    marking: shaky(64),
  }),
  sprite(10, 4, { kind: EXERCISE_KINDS.LISTEN_REPEAT, rating: SELF_RATINGS.OK, inReview: true }),
  sprite(19, 4, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "can i interest you in some paper mint tea",
    marking: shaky(75),
  }),
  sprite(19, 2, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "could i interest you in some pepper mint tea",
    marking: shaky(88),
  }),
  sprite(21, 1, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "we are sprites we spread balance to the forest",
    marking: shaky(89),
  }),
  sprite(10, 1, {
    kind: EXERCISE_KINDS.DICTATION,
    typed: "i bet we'll make a four tune",
    marking: missed(36),
    inReview: true,
  }),
  sprite(25, 1, { kind: EXERCISE_KINDS.LISTEN_REPEAT, rating: SELF_RATINGS.OK }),
  {
    video: VIDEOS.SINTEL,
    track: TRACKS.EN,
    cue: 6,
    daysAgo: 3,
    kind: EXERCISE_KINDS.DICTATION,
    typed: "what bring you the land",
    marking: missed(44),
  },
];

/** Lines she saved herself, with the day she did it. */
const SAVED: readonly { video: string; track: string; cue: number; daysAgo: number }[] = [
  { video: VIDEOS.SPRITE, track: TRACKS.EN, cue: 9, daysAgo: 20 },
  { video: VIDEOS.SPRITE, track: TRACKS.EN, cue: 3, daysAgo: 12 },
  { video: VIDEOS.SINTEL, track: TRACKS.EN, cue: 11, daysAgo: 2 },
  { video: VIDEOS.SINTEL, track: TRACKS.ZH, cue: 2, daysAgo: 1 },
  { video: VIDEOS.SINTEL, track: TRACKS.ZH_TW, cue: 0, daysAgo: 1 },
];

type Step = readonly [daysAgo: number, before: ReviewState, rating: ReviewRating, scheduledDays: number];
type Story = {
  video: string;
  track: string;
  cue: number;
  state: ReviewState;
  steps: readonly Step[];
  /** The state it goes back to when resumed. */
  resumeState?: ReviewState;
};
const R = REVIEW_RATINGS;
const S = REVIEW_STATES;
const STORIES: readonly Story[] = [
  {
    video: VIDEOS.SPRITE,
    track: TRACKS.EN,
    cue: 14,
    state: S.REVIEW,
    steps: [
      [7.9, S.NEW, R.GOOD, 0],
      [7, S.LEARNING, R.GOOD, 2],
      [5, S.REVIEW, R.GOOD, 5],
    ],
  },
  {
    video: VIDEOS.SPRITE,
    track: TRACKS.EN,
    cue: 10,
    state: S.RELEARNING,
    steps: [
      [4, S.NEW, R.HARD, 0],
      [3, S.LEARNING, R.GOOD, 2],
      [1, S.REVIEW, R.AGAIN, 1],
    ],
  },
  {
    video: VIDEOS.SPRITE,
    track: TRACKS.EN,
    cue: 9,
    state: S.REVIEW,
    steps: [
      [19, S.NEW, R.GOOD, 0],
      [18, S.LEARNING, R.GOOD, 3],
      [15, S.REVIEW, R.GOOD, 8],
      [7, S.REVIEW, R.EASY, 13],
    ],
  },
  {
    video: VIDEOS.SPRITE,
    track: TRACKS.EN,
    cue: 3,
    state: S.SUSPENDED,
    resumeState: S.REVIEW,
    steps: [
      [11, S.NEW, R.GOOD, 0],
      [10, S.LEARNING, R.EASY, 6],
    ],
  },
  {
    video: VIDEOS.SINTEL,
    track: TRACKS.ZH,
    cue: 2,
    state: S.LEARNING,
    steps: [[0.02, S.NEW, R.GOOD, 0]],
  },
];

function sentenceAt(video: string, track: string, cue: number): PracticeSentence | null {
  const view = findVideoFixture(video);
  const segment = view?.segmentsByTrack[track]?.[cue];
  if (!view || !segment) return null;
  return practiceSentenceOf({
    videoId: video,
    videoTitle: view.source.title,
    transcriptId: null,
    isSpokenInVideo: isSpokenIn(view.source, track),
    language: track,
    segment,
    index: cue,
    translation: view.segmentsByTrack[TRANSLATION_TRACK]?.[cue]?.text ?? "",
  });
}

export function addVideoPracticeFixtures(
  model: InstructorModel,
  learnerId: string,
  now: string,
): InstructorModel {
  const at = (daysAgo: number) => new Date(Date.parse(now) - daysAgo * MS_PER_DAY).toISOString();
  let next = model;
  for (const { video, track, cue, daysAgo } of SAVED) {
    const sentence = sentenceAt(video, track, cue);
    if (sentence) next = saveSentenceCard(next, learnerId, sentence, at(daysAgo));
  }
  const inOrder = ATTEMPTS.toSorted((a, b) => b.daysAgo - a.daysAgo);
  inOrder.forEach(({ video, track, cue, daysAgo, kind, typed, marking, rating, inReview }, index) => {
    const sentence = sentenceAt(video, track, cue);
    if (!sentence) return;
    const { score, outcome } = marking ?? RIGHT;
    const result = rating
      ? selfRatedResult(kind, rating)
      : gradedResult(kind, [typed ?? sentence.text], {
          score,
          outcome,
          correctCount: score === RIGHT.score ? 1 : 0,
          totalCount: 1,
          blanks: [],
        });
    const recorded = recordExerciseAttempt(
      next,
      learnerId,
      {
        id: `fx-attempt-${index}`,
        sentence,
        context: inReview ? EXERCISE_CONTEXTS.REVIEW : EXERCISE_CONTEXTS.SELF_STUDY,
        result,
      },
      at(daysAgo),
    );
    if (recorded.ok) next = recorded.model;
  });
  return addCardStories(next, learnerId, at);
}

/** Gives some of the cards a past, so the queue, the card page and the calendar have sentences in them. */
function addCardStories(
  model: InstructorModel,
  learnerId: string,
  at: (daysAgo: number) => string,
): InstructorModel {
  const logs: ReviewLog[] = [];
  let cards = model.reviewCards;
  STORIES.forEach(({ video, track, cue, state, steps, resumeState }, story) => {
    const sentence = sentenceAt(video, track, cue);
    const last = steps.at(-1);
    if (!sentence || !last) return;
    const id = sentenceCardId(learnerId, sentence);
    const dueAfter = ([daysAgo, , , days]: Step) => at(daysAgo - days);
    steps.forEach((step, index) =>
      logs.push({
        clientReviewId: `fx-sentence-${story}-${index}`,
        learnerId,
        cardId: id,
        word: sentence.text,
        stateBefore: step[1],
        rating: step[2],
        reviewedAt: at(step[0]),
        elapsedDays: 0,
        scheduledDays: step[3],
        dueAfter: dueAfter(step),
        durationMs: ANSWER_MS,
        algorithmVersion: REVIEW_ALGORITHM_VERSION,
        before: null,
      }),
    );
    const update = (card: ReviewCard): ReviewCard => ({
      ...card,
      state,
      resumeState: resumeState ?? null,
      due: dueAfter(last),
      stability: Math.max(last[3], 1),
      difficulty: 5,
      reps: steps.length,
      lapses: steps.filter(([, before, rating]) => before === S.REVIEW && rating === R.AGAIN).length,
      lastReviewedAt: at(last[0]),
      learningStep: state === S.LEARNING ? 1 : 0,
      scheduledDays: last[3],
    });
    cards = cards.map((card) => (card.id === id ? update(card) : card));
  });
  return {
    ...model,
    reviewCards: cards,
    reviewLogs: [...model.reviewLogs, ...logs].toSorted((a, b) => a.reviewedAt.localeCompare(b.reviewedAt)),
  };
}
