/**
 * "Review your own set": a student writes ten questions, practises them and follows what they missed.
 * Same look as the learning film; the pointer goes where the capture found each control (`points`).
 */
import { Easing } from "remotion";
import { Story, cursor, ease, h, picture, states } from "../learn/Film.js";
import {
  CLICKS,
  CUES,
  FPS,
  PASTE_FIRST,
  PASTE_STEP,
  QUESTIONS,
  TITLE_FRAMES,
  TITLE_TYPED,
} from "./timeline.js";

export const FILM = { fps: FPS, frames: Math.round(CUES.total * FPS), width: 1920, height: 1080 };

/** Arial has every Vietnamese letter, so no word mixes two faces. */
const FONT = "Arial, sans-serif";

/** A pointer that comes in from below and visits each named control as it is clicked. */
function pointer(t, points, names) {
  const keys = names.map((name) => [CLICKS[name] - 0.05, ...points[name]]);
  const [first, x, y] = keys[0];
  return cursor(
    t,
    [[first - 0.7, x + 120, y + 110], ...keys],
    names.map((name) => CLICKS[name]),
  );
}

const typedAt = (t, [from, to], frames) => Math.round(ease(t, from, to, 0, frames, Easing.linear));
const pasted = (t) => Math.max(0, Math.min(QUESTIONS, Math.floor((t - PASTE_FIRST) / PASTE_STEP) + 1));

const scenes = (points) => [
  { at: CUES.library, draw: (t) => [picture("library.png"), pointer(t, points, ["create"])] },
  { at: CUES.title, draw: (t) => picture(`title${typedAt(t, TITLE_TYPED, TITLE_FRAMES)}.png`) },
  {
    at: CUES.paste,
    draw: (t) =>
      states(t, [
        [0, `paste${pasted(t)}.png`, 0.01],
        [PASTE_FIRST + PASTE_STEP * QUESTIONS + 0.5, "pasted.png", 0.4],
      ]),
  },
  {
    at: CUES.save,
    draw: (t) => [
      ...states(t, [
        [0, "pasted.png"],
        [CLICKS.save + 0.2, "saved.png", 0.2],
      ]),
      pointer(t, points, ["save"]),
    ],
  },
  {
    at: CUES.cards,
    draw: (t) => [
      ...states(t, [
        [0, "card1.png"],
        [CLICKS.flip + 0.1, "card1-back.png", 0.3],
        [CLICKS.known + 0.15, "card2.png", 0.3],
        [CLICKS.flipMissed + 0.1, "card2-back.png", 0.3],
        [CLICKS.missed + 0.15, "card-done.png", 0.35],
      ]),
      t < CLICKS.missed + 0.6 ? pointer(t, points, ["flip", "known", "flipMissed", "missed"]) : null,
    ],
  },
  {
    at: CUES.race,
    draw: (t) => [
      ...states(t, [
        [0, "race-ready.png"],
        [CLICKS.start + 0.2, "race-q1.png", 0.3],
        [CLICKS.right + 0.05, "race-right.png", 0.12],
        [CLICKS.right + 0.9, "race-q2.png", 0.25],
        [CLICKS.wrong + 0.05, "race-wrong.png", 0.12],
        [CUES.race + 6.6, "race-done.png", 0.35],
      ]),
      t < CUES.race + 6.4 ? pointer(t, points, ["start", "right", "wrong"]) : null,
    ],
  },
  {
    at: CUES.progress,
    draw: (t) => [
      ...states(t, [
        [0, "progress.png"],
        [CLICKS.again + 0.2, "again.png", 0.35],
      ]),
      t < CLICKS.again + 0.8 ? pointer(t, points, ["again"]) : null,
    ],
  },
  {
    at: CUES.mistakes,
    draw: (t) => [
      ...states(t, [
        [0, "mistakes.png"],
        [CLICKS.answer + 0.15, "mistakes-answer.png", 0.25],
      ]),
      pointer(t, points, ["answer"]),
    ],
  },
  { at: CUES.boxes, draw: () => picture("boxes.png") },
  { at: CUES.list, draw: () => picture("list.png") },
];

/* One small label per chapter: [from, to, text]. */
const CAPTIONS = [
  [0.2, CUES.title, "Soạn bài ôn của riêng bạn"],
  [CUES.title, CUES.paste, "Đặt tên bài ôn"],
  [CUES.paste, CUES.save, "Dán câu hỏi, dấu * là đáp án đúng"],
  [CUES.save, CUES.cards, "Lưu lại để theo dõi tiến bộ"],
  [CUES.cards, CUES.race, "Lật thẻ, tự chấm"],
  [CUES.race, CUES.progress, "Chạy đua 60 giây"],
  [CUES.progress, CLICKS.again, "Biết câu nào đã thuộc"],
  [CLICKS.again, CUES.mistakes, "Ôn riêng câu chưa thuộc"],
  [CUES.mistakes, CUES.boxes, "Câu sai vào sổ lỗi sai"],
  [CUES.boxes, CUES.list, "Câu hay quên quay lại sớm hơn"],
  [CUES.list, CUES.end, "Giữ chuỗi ngày học"],
  [CUES.end, CUES.total + 1, "Tự soạn, tự ôn, nhớ lâu."],
];

export const Film = ({ points }) => h(Story, { scenes: scenes(points), captions: CAPTIONS, font: FONT });
