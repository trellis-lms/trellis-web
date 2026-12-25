/**
 * A live room as the messages of its server tell it: what is kept between messages, and the views
 * the screens draw. Positions count from 1 on the wire and from 0 on screen; the server's times are
 * moved onto this browser's clock.
 */
import {
  LIVE_IN,
  LIVE_REFUSALS,
  WIRE_KINDS,
  WIRE_PHASES,
  type WirePhase,
} from "./liveChallenge.api.constants";
import type {
  LiveChallengeHead,
  LiveClosedDto,
  LiveFinishedDto,
  LiveOpenDto,
  LiveOwnResultDto,
  LivePrepareDto,
  LiveResultsDto,
  LiveServerMessage,
  LiveSnapshotDto,
  LiveStandingDto,
  MyLiveResultDto,
} from "./liveChallenge.api.types";
import {
  LIVE_ANSWER_STATES as S,
  LIVE_PHASES as P,
  LIVE_QUESTION_KINDS as K,
  LIVE_TIMING as T,
  type LiveAnswerState,
} from "./liveChallenge.constants";
import type {
  LiveBoardRow,
  LiveHostRoom,
  LiveOwnRow,
  LivePlayerRoom,
  LiveQuestion,
  LiveSettings,
} from "./liveChallenge.types";

const HALF = 2;
const MS = 1000;

type PendingAnswer = { position: number; choices: readonly string[] };

export type LiveRoomState = {
  phase: WirePhase;
  position: number;
  questionCount: number;
  playerCount: number;
  lobby: LiveSnapshotDto["lobby"];
  settings: LiveSnapshotDto["settings"];
  isPaused: boolean;
  nextAt: string | undefined;
  prepare: LivePrepareDto | null;
  question: LiveOpenDto | null;
  closed: LiveClosedDto | null;
  finished: LiveFinishedDto | null;
  answeredIds: readonly string[];
  /** Browser-clock milliseconds. */
  revealedAt: number | null;
  me: { id: string; name: string; points: number; rank: number | null } | null;
  /** What the server holds for this question. */
  stored: readonly string[] | null;
  /** Sent, and not confirmed yet. */
  pending: PendingAnswer | null;
  isLate: boolean;
  /** Server clock minus browser clock, from the quickest question and answer so far. */
  clock: { offset: number; roundTrip: number };
};

const parse = (at: string) => Date.parse(at);

function fromSnapshot(before: LiveRoomState | null, data: LiveSnapshotDto, now: number): LiveRoomState {
  const clock = before?.clock ?? { offset: parse(data.serverTime) - now, roundTrip: Infinity };
  const isSame = before?.position === data.position;
  const isAnswering = data.phase === "OPEN" || data.phase === "CLOSING";
  const started = data.nextAt
    ? parse(data.nextAt) - clock.offset - T.REVEAL_ANSWERS_MS - T.REVEAL_BOARD_MS
    : // Held for an unknown time: whoever comes in sees where the class is, the board.
      now - T.REVEAL_ANSWERS_MS - T.REVEAL_BOARD_MS;
  return {
    phase: data.phase,
    position: data.position,
    questionCount: data.questionCount,
    playerCount: data.lobby.playerCount,
    lobby: data.lobby,
    settings: data.settings,
    isPaused: data.paused,
    nextAt: data.nextAt,
    prepare: data.prepare ?? null,
    question: data.question ?? null,
    closed: data.closed ?? null,
    finished: null,
    answeredIds: data.progress?.answeredPlayerIds ?? [],
    revealedAt: data.phase === "REVEAL" ? ((isSame ? before.revealedAt : null) ?? started) : null,
    me: data.you
      ? { id: data.you.playerId, name: data.you.name, points: data.you.points, rank: data.rank ?? null }
      : null,
    stored: data.answered ?? null,
    pending: isSame && isAnswering && !data.answered ? before.pending : null,
    isLate: isSame && !data.answered ? before.isLate : false,
    clock,
  };
}

const withOwn = (me: LiveRoomState["me"], you: LiveOwnResultDto | undefined) =>
  me && you ? { ...me, points: you.points, rank: you.rank ?? null } : me;

/** The room after one more message. Nothing counts before the first snapshot. */
export function afterMessage(
  room: LiveRoomState | null,
  message: LiveServerMessage,
  now: number,
): LiveRoomState | null {
  if (message.type === LIVE_IN.SNAPSHOT) return fromSnapshot(room, message.data, now);
  if (!room) return null;
  switch (message.type) {
    case LIVE_IN.LOBBY:
      return { ...room, lobby: message.data, playerCount: message.data.playerCount };
    case LIVE_IN.PREPARE:
      return {
        ...room,
        phase: "PREPARE",
        position: message.data.position,
        questionCount: message.data.questionCount,
        nextAt: undefined,
        prepare: message.data,
        question: null,
        closed: null,
        answeredIds: [],
        revealedAt: null,
        stored: null,
        pending: null,
        isLate: false,
      };
    case LIVE_IN.OPEN:
      return { ...room, phase: "OPEN", position: message.data.position, question: message.data };
    case LIVE_IN.CLOSING:
      return { ...room, phase: "CLOSING" };
    case LIVE_IN.CLOSED:
      return {
        ...room,
        phase: "REVEAL",
        closed: message.data,
        playerCount: message.data.playerCount,
        isPaused: message.data.paused,
        nextAt: message.data.nextAt,
        revealedAt: now,
        me: withOwn(room.me, message.data.you),
        stored: message.data.you ? message.data.you.choices : room.stored,
        pending: null,
      };
    case LIVE_IN.ACCEPTED:
      return message.data.position === room.position
        ? { ...room, stored: message.data.choices, pending: null, isLate: false }
        : room;
    case LIVE_IN.REFUSED: {
      if (message.data.position !== room.position) return room;
      // Not stored is the server's trouble: the answer stays pending and is sent again.
      if (message.data.reason === LIVE_REFUSALS.NOT_STORED) return room;
      return { ...room, pending: null, isLate: message.data.reason === LIVE_REFUSALS.TOO_LATE };
    }
    case LIVE_IN.PROGRESS:
      return message.data.position === room.position
        ? { ...room, answeredIds: message.data.answeredPlayerIds ?? [] }
        : room;
    case LIVE_IN.PAUSED:
      return { ...room, isPaused: message.data.paused, nextAt: message.data.nextAt };
    case LIVE_IN.FINISHED:
      return {
        ...room,
        phase: message.data.phase,
        finished: message.data,
        playerCount: message.data.playerCount,
        nextAt: undefined,
        me: withOwn(room.me, message.data.you),
      };
    case LIVE_IN.PONG: {
      const roundTrip = now - message.data.sentAt;
      if (roundTrip < 0 || roundTrip >= room.clock.roundTrip) return room;
      const sentAndHalf = message.data.sentAt + roundTrip / HALF;
      return { ...room, clock: { offset: message.data.serverTime - sentAndHalf, roundTrip } };
    }
    // The connection itself tells why it ended; a refused command is followed by a snapshot.
    case LIVE_IN.REMOVED:
    case LIVE_IN.ERROR:
      return room;
  }
}

/** The answer shows as chosen at once; "received" waits for the server. */
export const withPending = (room: LiveRoomState, choices: readonly string[]): LiveRoomState => ({
  ...room,
  pending: { position: room.position, choices },
  isLate: false,
});

const settingsOf = (settings: LiveSnapshotDto["settings"]): LiveSettings => ({
  secondsPerQuestion: settings.secondsPerQuestion,
  isSpeedScored: settings.speedPoints,
  isBoardShown: settings.showLeaderboard,
});

const rowOf = (row: LiveStandingDto): LiveBoardRow => ({
  id: row.playerId,
  name: row.name,
  rank: row.rank,
  points: row.points,
  gained: row.earned,
  previousRank: row.previousRank ?? null,
});

function questionOf({ question, prepare, clock, settings }: LiveRoomState): LiveQuestion | null {
  const asked = question ?? prepare;
  if (!asked) return null;
  const opensAt = parse(asked.opensAt) - clock.offset;
  return {
    kind: WIRE_KINDS[asked.type] ?? K.SINGLE,
    prompt: asked.prompt,
    options: (question?.options ?? []).map(({ id, text }) => ({ id, text: text ?? id })),
    opensAt,
    closesAt: question ? parse(question.closesAt) - clock.offset : opensAt + settings.secondsPerQuestion * MS,
  };
}

const namesOf = (head: LiveChallengeHead) => ({
  id: head.id,
  classId: head.classId,
  className: head.className ?? "",
  examTitle: head.examTitle,
  teacherName: head.teacherName ?? "",
  questionCount: head.questionCount,
  settings: settingsOf(head.settings),
});

/** The parts both sides see while the game is on. */
function playingOf(head: LiveChallengeHead, room: LiveRoomState) {
  const phase = WIRE_PHASES[room.phase],
    isOver = phase === P.FINISHED || phase === P.CANCELLED,
    { closed } = room;
  return {
    ...namesOf(head),
    phase,
    position: room.position - 1,
    questionCount: room.questionCount,
    playerCount: room.playerCount,
    question: isOver ? null : questionOf(room),
    reveal:
      phase === P.REVEAL && closed
        ? {
            correct: closed.correctChoices,
            counts: Object.fromEntries(closed.optionCounts.map(({ id, count }) => [id, count])),
          }
        : null,
    isVoided: phase === P.REVEAL && Boolean(closed?.voided),
    revealedAt: phase === P.REVEAL ? room.revealedAt : null,
    nextAt: phase === P.REVEAL && room.nextAt ? parse(room.nextAt) - room.clock.offset : null,
    isPaused: room.isPaused,
  };
}

/** The parts both sides see once the game is over, read from the stored results. */
const overOf = (head: LiveChallengeHead, playerCount: number) => ({
  ...namesOf(head),
  phase: WIRE_PHASES[head.phase],
  position: head.position - 1,
  playerCount,
  question: null,
  reveal: null,
  isVoided: false,
  revealedAt: null,
  nextAt: null,
  isPaused: false,
});

const stateOf = (answer: { correct: boolean } | undefined): LiveAnswerState =>
  !answer ? S.NONE : answer.correct ? S.RIGHT : S.WRONG;

function reportOf({ players, questions }: LiveResultsDto): NonNullable<LiveHostRoom["report"]> {
  // A question the server lost to a restart counts for nobody, so it is in neither table.
  const counted = questions.filter((question) => !question.voided);
  const answerOf = (player: LiveResultsDto["players"][number], position: number) =>
    stateOf(player.answers.find((answer) => answer.position === position));
  return {
    players: players.map((player) => ({
      id: player.playerId,
      name: player.name,
      rank: player.rank,
      points: player.points,
      gained: 0,
      previousRank: null,
      right: player.correctCount,
      answers: counted.map(({ position }) => answerOf(player, position)),
    })),
    questions: counted.map(({ position, prompt }) => {
      const states = players.map((player) => answerOf(player, position));
      const count = (state: LiveAnswerState) => states.filter((item) => item === state).length;
      return {
        position: position - 1,
        prompt,
        right: count(S.RIGHT),
        wrong: count(S.WRONG),
        unanswered: count(S.NONE),
      };
    }),
  };
}

export function hostRoomOf(head: LiveChallengeHead, room: LiveRoomState): LiveHostRoom {
  const answered = new Set(room.answeredIds);
  const { finished, closed, lobby } = room;
  const byPoints = [...lobby.players].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  return {
    ...playingOf(head, room),
    skippedCount: head.skippedCount,
    players: lobby.players
      .map(({ playerId, name, connected }) => ({
        id: playerId,
        name,
        isConnected: connected,
        hasAnswered: answered.has(playerId),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    answeredCount: room.phase === "REVEAL" ? (closed?.answeredCount ?? 0) : answered.size,
    board:
      (finished ?? closed)?.leaderboard.map(rowOf) ??
      // Between two reveals the places follow from the points everybody has.
      byPoints.map(({ playerId, name, points }) => ({
        id: playerId,
        name,
        points,
        rank: byPoints.findIndex((other) => other.points === points) + 1,
        gained: 0,
        previousRank: null,
      })),
    report: null,
  };
}

export function finishedHostRoom(head: LiveChallengeHead, results: LiveResultsDto | undefined): LiveHostRoom {
  const report = results ? reportOf(results) : null;
  return {
    ...overOf(head, results?.players.length ?? head.playerCount),
    skippedCount: head.skippedCount,
    players: [],
    answeredCount: 0,
    board: report?.players ?? [],
    report,
  };
}

function ownOutcome({ phase, closed }: LiveRoomState): LiveAnswerState | null {
  if (phase !== "REVEAL") return null;
  const you = closed?.you;
  return stateOf(you?.choices.length ? you : undefined);
}

const answersOf = ({ questions, answers }: MyLiveResultDto) =>
  questions
    .filter((question) => !question.voided)
    .map(({ position, prompt }) => ({
      position: position - 1,
      prompt,
      state: stateOf(answers.find((answer) => answer.position === position)),
    }));

export function playerRoomOf(
  head: LiveChallengeHead,
  room: LiveRoomState,
  result: MyLiveResultDto | undefined,
): LivePlayerRoom {
  const { me, closed, finished } = room,
    base = playingOf(head, room),
    shown = finished ?? closed;
  return {
    ...base,
    me: me
      ? {
          ...me,
          gained: base.phase === P.REVEAL ? (closed?.you?.earned ?? 0) : 0,
          previousRank: closed?.you?.previousRank ?? null,
        }
      : null,
    isRemoved: false,
    answer: room.stored ?? room.pending?.choices ?? null,
    isAnswerStored: room.stored !== null,
    isAnswerLate: room.isLate,
    outcome: ownOutcome(room),
    board:
      base.settings.isBoardShown && shown
        ? { rows: shown.leaderboard.map(rowOf), tiedBeyond: shown.moreAtLastRank }
        : null,
    answers: base.phase === P.FINISHED && result ? answersOf(result) : null,
  };
}

/** A game opened after its end. The board of the class was shown then; now each reads their own result. */
export function finishedPlayerRoom(
  head: LiveChallengeHead,
  result: MyLiveResultDto | undefined,
): LivePlayerRoom {
  const me: LiveOwnRow | null = result
    ? { id: "", name: "", points: result.points, rank: result.rank ?? null, gained: 0, previousRank: null }
    : null;
  return {
    ...overOf(head, result?.playerCount ?? head.playerCount),
    me,
    isRemoved: false,
    answer: null,
    isAnswerStored: false,
    isAnswerLate: false,
    outcome: null,
    board: null,
    answers: result ? answersOf(result) : null,
  };
}
