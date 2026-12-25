/**
 * The live room without a server: a pure model of one room, advanced only by the time asked about.
 * The socket client replaces this file and `liveChallenge.sampleStore.ts`; both build the same room
 * views, so the screens do not change.
 */
import {
  LIVE_ANSWER_STATES as S,
  LIVE_LIMITS,
  LIVE_PHASES as P,
  LIVE_TIMING as T,
  type LiveAnswerState,
  type LivePhase,
  type LiveQuestionKind,
} from "./liveChallenge.constants";
import { isSameChoice, questionPoints, rankRows, sharedBoard } from "./liveChallenge.board";
import type {
  LiveBoardRow,
  LiveHostRoom,
  LiveOption,
  LivePlayerRoom,
  LiveSettings,
  LiveStep,
} from "./liveChallenge.types";

const MS = 1000;

export type SampleQuestion = {
  kind: LiveQuestionKind;
  prompt: string;
  options: LiveOption[];
  correct: string[];
};
type SamplePlayer = {
  id: string;
  name: string;
  joinedAt: number;
  isRemoved: boolean;
  /** The chance a played classmate answers right; null for a person at a screen. */
  skill: number | null;
};
type SampleAnswer = { choices: string[]; at: number };
type SampleTurn = {
  preparedAt: number;
  closedAt: number | null;
  /** When the teacher let the game move on again; the wait then starts over. */
  resumedAt: number | null;
  answers: Record<string, SampleAnswer>;
};
export type SampleRoom = {
  id: string;
  classId: string;
  className: string;
  examTitle: string;
  teacherName: string;
  settings: LiveSettings;
  questions: SampleQuestion[];
  skippedCount: number;
  createdAt: number;
  players: SamplePlayer[];
  turns: SampleTurn[];
  isPaused: boolean;
  finishedAt: number | null;
  cancelledAt: number | null;
};

/** Fills the room up to the size of a usual class, so the board and the counts look as they will. */
const EXTRA_PLAYERS = [
  "Bảo Ngọc",
  "Gia Huy",
  "Khánh Linh",
  "Quang Minh",
  "Thảo Vy",
  "Đức Anh",
  "Hà My",
  "Tuấn Kiệt",
  "Phương Uyên",
  "Hoàng Long",
  "Mai Chi",
  "Nhật Nam",
] as const;
const SAMPLE_PLAY = {
  JOIN_EVERY_MS: 450,
  SKILLS: [0.9, 0.55, 0.75, 0.4, 0.65, 0.8, 0.5],
  /** A played classmate answers somewhere between these shares of the time. */
  EARLIEST: 0.12,
  LATEST: 0.85,
  SKIP_CHANCE: 0.05,
} as const;

export function newSampleRoom(
  input: Pick<
    SampleRoom,
    | "id"
    | "classId"
    | "className"
    | "examTitle"
    | "teacherName"
    | "settings"
    | "questions"
    | "skippedCount"
    | "createdAt"
  > & { members: readonly { id: string; name: string }[] },
): SampleRoom {
  const { members, ...room } = input;
  const names = [
    ...members,
    ...EXTRA_PLAYERS.map((name, index) => ({ id: `sample-player-${index + 1}`, name })),
  ].slice(0, LIVE_LIMITS.MAX_PLAYERS - 1);
  return {
    ...room,
    players: names.map(({ id, name }, index) => ({
      id,
      name,
      joinedAt: input.createdAt + (index + 1) * SAMPLE_PLAY.JOIN_EVERY_MS,
      isRemoved: false,
      skill: SAMPLE_PLAY.SKILLS[index % SAMPLE_PLAY.SKILLS.length] ?? 1,
    })),
    turns: [],
    isPaused: false,
    finishedAt: null,
    cancelledAt: null,
  };
}

const limitMs = (room: SampleRoom) => room.settings.secondsPerQuestion * MS;
const opensAt = (turn: SampleTurn) => turn.preparedAt + T.PREPARE_MS;
const present = (room: SampleRoom, at: number) =>
  room.players.filter((player) => !player.isRemoved && player.joinedAt <= at);

/** A question ends at its time limit, at the teacher's click, or with the last expected answer. */
function closesAt(room: SampleRoom, turn: SampleTurn): number {
  const open = opensAt(turn);
  const expected = present(room, open).map((player) => turn.answers[player.id]?.at ?? Infinity);
  const everyoneAt = expected.length ? Math.max(...expected) : Infinity;
  return Math.min(open + limitMs(room), turn.closedAt ?? Infinity, everyoneAt);
}

export function phaseOf(room: SampleRoom, now: number): LivePhase {
  if (room.cancelledAt !== null) return P.CANCELLED;
  if (room.finishedAt !== null) return P.FINISHED;
  const turn = room.turns.at(-1);
  if (!turn) return P.LOBBY;
  if (now < opensAt(turn)) return P.PREPARE;
  const close = closesAt(room, turn);
  if (now < close) return P.OPEN;
  return now < close + T.SAVING_MS ? P.CLOSING : P.REVEAL;
}
export const isRoomOver = (room: SampleRoom) => room.finishedAt !== null || room.cancelledAt !== null;

const isAt = (room: SampleRoom, step: LiveStep, now: number) =>
  room.turns.length - 1 === step.position && phaseOf(room, now) === step.phase;

function playedAnswers(room: SampleRoom, question: SampleQuestion, open: number) {
  const wrongOptions = question.options.filter((option) => !question.correct.includes(option.id));
  const answers: Record<string, SampleAnswer> = {};
  for (const player of present(room, open)) {
    if (player.skill === null || Math.random() < SAMPLE_PLAY.SKIP_CHANCE) continue;
    const wrong = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
    const isRight = !wrong || Math.random() < player.skill;
    const share = SAMPLE_PLAY.EARLIEST + Math.random() * (SAMPLE_PLAY.LATEST - SAMPLE_PLAY.EARLIEST);
    answers[player.id] = {
      choices: isRight ? question.correct : [wrong.id],
      at: Math.round(open + share * limitMs(room)),
    };
  }
  return answers;
}

/** Shows the next question; the first one starts the game. */
export function openNext(room: SampleRoom, step: LiveStep, now: number): SampleRoom {
  const question = room.questions[room.turns.length];
  const isReady = step.phase === P.LOBBY || step.phase === P.REVEAL;
  if (!question || !isReady || !isAt(room, step, now) || !present(room, now).length) return room;
  const turn: SampleTurn = { preparedAt: now, closedAt: null, resumedAt: null, answers: {} };
  return {
    ...room,
    turns: [...room.turns, { ...turn, answers: playedAnswers(room, question, opensAt(turn)) }],
  };
}
const withLastTurn = (room: SampleRoom, change: (turn: SampleTurn) => SampleTurn): SampleRoom => ({
  ...room,
  turns: room.turns.map((turn, index) => (index === room.turns.length - 1 ? change(turn) : turn)),
});
export function closeNow(room: SampleRoom, step: LiveStep, now: number): SampleRoom {
  if (step.phase !== P.OPEN || !isAt(room, step, now)) return room;
  return withLastTurn(room, (turn) => ({ ...turn, closedAt: now }));
}
export function setPaused(room: SampleRoom, isPaused: boolean, now: number): SampleRoom {
  const next = { ...room, isPaused };
  return isPaused ? next : withLastTurn(next, (turn) => ({ ...turn, resumedAt: now }));
}

function movesOnAt(room: SampleRoom, now: number): number | null {
  const turn = room.turns.at(-1);
  if (!turn || room.isPaused || phaseOf(room, now) !== P.REVEAL) return null;
  const from = Math.max(closesAt(room, turn) + T.SAVING_MS, turn.resumedAt ?? 0);
  return from + T.REVEAL_ANSWERS_MS + T.REVEAL_BOARD_MS;
}
/** The next question, or the end after the last one, once its time has come. */
export function moveOnWhenDue(room: SampleRoom, now: number): SampleRoom {
  const at = movesOnAt(room, now);
  if (at === null || now < at) return room;
  return room.turns.length < room.questions.length
    ? openNext(room, { phase: P.REVEAL, position: room.turns.length - 1 }, now)
    : finishRoom(room, now);
}
/** An open question counts up to now; one still being read was never asked. With none, the game is called off. */
export function finishRoom(room: SampleRoom, now: number): SampleRoom {
  if (isRoomOver(room)) return room;
  const phase = phaseOf(room, now);
  const { turns } =
    phase === P.OPEN
      ? withLastTurn(room, (turn) => ({ ...turn, closedAt: now }))
      : phase === P.PREPARE
        ? { turns: room.turns.slice(0, -1) }
        : room;
  return turns.length ? { ...room, turns, finishedAt: now } : { ...room, turns, cancelledAt: now };
}
export function removePlayer(room: SampleRoom, playerId: string): SampleRoom {
  return {
    ...room,
    players: room.players.map((player) => (player.id === playerId ? { ...player, isRemoved: true } : player)),
  };
}
/** Seats a person; a classmate the sample was playing becomes that person. */
export function seatPlayer(room: SampleRoom, person: { id: string; name: string }, now: number): SampleRoom {
  const seat = room.players.find((player) => player.id === person.id);
  if (isRoomOver(room) || seat?.isRemoved || (seat && seat.skill === null)) return room;
  if (!seat && present(room, now).length >= LIVE_LIMITS.MAX_PLAYERS) return room;
  const seated: SamplePlayer = { ...person, joinedAt: now, isRemoved: false, skill: null };
  return { ...room, players: [...room.players.filter((player) => player.id !== person.id), seated] };
}
export function answerQuestion(
  room: SampleRoom,
  playerId: string,
  position: number,
  choices: readonly string[],
  now: number,
): SampleRoom {
  const turn = room.turns.at(-1);
  const isSeated = room.players.some((player) => player.id === playerId && !player.isRemoved);
  if (!turn || !choices.length || !isSeated || !isAt(room, { phase: P.OPEN, position }, now)) return room;
  // The first answer is final.
  if (turn.answers[playerId]) return room;
  return withLastTurn(room, (last) => ({
    ...last,
    answers: { ...last.answers, [playerId]: { choices: [...choices], at: now } },
  }));
}

/** The questions whose answers are known: every closed one. */
const closedTurns = (room: SampleRoom, now: number) =>
  isRoomOver(room) || phaseOf(room, now) === P.REVEAL ? room.turns : room.turns.slice(0, -1);

function resultOf(room: SampleRoom, playerId: string, position: number) {
  const turn = room.turns[position],
    question = room.questions[position];
  const answer = turn?.answers[playerId];
  if (!turn || !question || !answer || answer.at > closesAt(room, turn)) return { state: S.NONE, points: 0 };
  const isRight = isSameChoice(answer.choices, question.correct);
  return {
    state: isRight ? S.RIGHT : S.WRONG,
    points: questionPoints(isRight, answer.at - opensAt(turn), limitMs(room), room.settings.isSpeedScored),
  };
}

function boardOf(room: SampleRoom, now: number): LiveBoardRow[] {
  const closed = closedTurns(room, now);
  return rankRows(
    present(room, now).map(({ id, name }) => {
      const points = closed.map((_, position) => resultOf(room, id, position).points);
      return {
        id,
        name,
        points: points.reduce((sum, value) => sum + value, 0),
        gained: points.at(-1) ?? 0,
      };
    }),
    closed.length > 1,
  );
}

function baseOf(room: SampleRoom, now: number) {
  const phase = phaseOf(room, now),
    turn = room.turns.at(-1),
    position = room.turns.length - 1,
    question = room.questions[position];
  const isOver = isRoomOver(room);
  const counted = turn ? Object.values(turn.answers).filter((item) => item.at <= closesAt(room, turn)) : [];
  return {
    id: room.id,
    classId: room.classId,
    className: room.className,
    examTitle: room.examTitle,
    teacherName: room.teacherName,
    settings: room.settings,
    phase,
    position,
    questionCount: room.questions.length,
    playerCount: present(room, now).length,
    question:
      turn && question && !isOver
        ? {
            kind: question.kind,
            prompt: question.prompt,
            options: phase === P.PREPARE ? [] : question.options,
            opensAt: opensAt(turn),
            closesAt: opensAt(turn) + limitMs(room),
          }
        : null,
    reveal:
      question && phase === P.REVEAL
        ? {
            correct: question.correct,
            counts: Object.fromEntries(
              question.options.map(({ id }) => [
                id,
                counted.filter((item) => item.choices.includes(id)).length,
              ]),
            ),
          }
        : null,
    isVoided: false,
    revealedAt: turn && phase === P.REVEAL ? closesAt(room, turn) + T.SAVING_MS : null,
    nextAt: movesOnAt(room, now),
    isPaused: room.isPaused,
  };
}

export function hostView(room: SampleRoom, now: number): LiveHostRoom {
  const base = baseOf(room, now),
    turn = room.turns.at(-1),
    board = boardOf(room, now);
  const players = present(room, now)
    .map(({ id, name }) => ({
      id,
      name,
      isConnected: true,
      hasAnswered: Boolean(turn && (turn.answers[id]?.at ?? now) < now),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const statesOf = (position: number) => board.map((row) => resultOf(room, row.id, position).state);
  const count = (states: readonly LiveAnswerState[], state: LiveAnswerState) =>
    states.filter((item) => item === state).length;
  return {
    ...base,
    skippedCount: room.skippedCount,
    players,
    answeredCount: players.filter((player) => player.hasAnswered).length,
    board,
    report:
      base.phase === P.FINISHED
        ? {
            players: board.map((row) => {
              const answers = room.turns.map((_, position) => resultOf(room, row.id, position).state);
              return { ...row, answers, right: count(answers, S.RIGHT) };
            }),
            questions: room.turns.map((_, position) => {
              const states = statesOf(position);
              return {
                position,
                prompt: room.questions[position]?.prompt ?? "",
                right: count(states, S.RIGHT),
                wrong: count(states, S.WRONG),
                unanswered: count(states, S.NONE),
              };
            }),
          }
        : null,
  };
}

export function playerView(room: SampleRoom, playerId: string, now: number): LivePlayerRoom {
  const base = baseOf(room, now),
    board = boardOf(room, now),
    turn = room.turns.at(-1);
  return {
    ...base,
    me: board.find((row) => row.id === playerId) ?? null,
    isRemoved: room.players.some((player) => player.id === playerId && player.isRemoved),
    answer: turn?.answers[playerId]?.choices ?? null,
    isAnswerStored: Boolean(turn?.answers[playerId]),
    isAnswerLate: false,
    outcome: base.phase === P.REVEAL ? resultOf(room, playerId, base.position).state : null,
    board: room.settings.isBoardShown ? sharedBoard(board) : null,
    answers:
      base.phase === P.FINISHED
        ? room.turns.map((_, position) => ({
            position,
            prompt: room.questions[position]?.prompt ?? "",
            state: resultOf(room, playerId, position).state,
          }))
        : null,
  };
}
