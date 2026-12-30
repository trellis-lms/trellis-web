/**
 * The class and exam chain on genuine screens, in the look of the learning film: a paper desk, one window,
 * a camera that moves gently to what the caption names.
 */
import { createElement as h } from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import { Captions, Closing, Paper, camera, cursor, ease, picture, place } from "./desk.js";
import { CLICK_AT, FPS, TYPED_BY, timeline } from "./timeline.js";

export const SIZE = { width: 1920, height: 1080 };
/** Same shape as the recorded pages, so a whole page fills the window. */
const VIEW = { x: 256, y: 168, w: 1408, h: 880 };
const MOVE = 0.8;
const MAX_ZOOM = 1.25;
const TINTS = [
  "#f7f2e4",
  "#eef0fb",
  "#f9eee8",
  "#ebf4ee",
  "#eef1fa",
  "#f8f1e1",
  "#eaf3f1",
  "#f8ede9",
  "#f8f1df",
];

/** Toward the control, or the whole dialog while one is open; never past the edge of the page. */
function pose(step, page) {
  const base = VIEW.w / page.w;
  const box = step.box;
  if (!box) return { fx: page.w / 2, fy: page.h / 2, z: base };
  const focus = step.dialog ?? box;
  const wanted = Math.min(VIEW.w / (focus.width * 1.25), VIEW.h / (focus.height * 1.25));
  const z = Math.min(base * MAX_ZOOM, Math.max(base, wanted));
  return { fx: focus.x + focus.width / 2, fy: focus.y + focus.height / 2, z };
}

/** A point of the recorded page as it shows in the window once the camera has arrived. */
function onScreen(step, page) {
  const at = place(page, pose(step, page));
  // The window is as large as the learning film's, which `place` is written for.
  const box = step.box ?? { x: page.w / 2, y: page.h / 2, width: 0, height: 0 };
  return [at.x + (box.x + Math.min(box.width / 2, 260)) * at.z, at.y + (box.y + box.height / 2) * at.z];
}

function shown(step, t, page) {
  const typed = step.typing ? ease(t, step.at, step.at + step.length * TYPED_BY, 0, 1, Easing.linear) : 0;
  const name = step.frames[Math.min(step.frames.length - 1, Math.floor(typed * step.frames.length))];
  return picture(name, page);
}

export function Film({ steps: recorded, viewport, captions: texts, groups, closing }) {
  const t = useCurrentFrame() / FPS;
  const { steps, captions, end, total } = timeline(recorded, groups);
  const page = { w: viewport.width, h: viewport.height };
  let index = 0;
  for (let i = 1; i < steps.length; i++) if (t >= steps[i].at) index = i;
  const step = steps[index];

  const moves = steps.slice(1).map((next) => [next.at, MOVE, pose(next, page)]);
  const at = place(page, camera(t, pose(steps[0], page), moves));
  const fade = index === 0 ? 1 : ease(t, step.at, step.at + 0.2, 0, 1, Easing.linear);
  const pointer = cursor(
    t,
    steps.map((s) => [Math.max(0.5, s.at + Math.min(MOVE, s.length * 0.6)), ...onScreen(s, page)]),
    steps.filter((s) => s.click).map((s) => s.at + s.length * CLICK_AT),
  );

  return h(
    AbsoluteFill,
    { style: { overflow: "hidden" } },
    h(Paper, {
      t,
      tints: captions.map((entry, i) => [entry.from, TINTS[i % TINTS.length]]),
    }),
    h(
      "div",
      {
        style: {
          position: "absolute",
          left: VIEW.x,
          top: VIEW.y,
          width: VIEW.w,
          height: VIEW.h,
          borderRadius: 18,
          overflow: "hidden",
          background: "#f7f8fa",
          boxShadow: "0 30px 70px rgba(70,52,20,.20), 0 4px 14px rgba(70,52,20,.12)",
          transformOrigin: "50% 0",
          transform: `scale(${1 - 0.14 * ease(t, end, end + 0.8)})`,
        },
      },
      h(
        "div",
        {
          style: {
            position: "absolute",
            left: 0,
            top: 0,
            width: page.w,
            height: page.h,
            transformOrigin: "0 0",
            transform: `translate(${at.x}px, ${at.y}px) scale(${at.z})`,
          },
        },
        fade < 1 ? h("div", { key: "before" }, shown(steps[index - 1], t, page)) : null,
        h("div", { key: "now", style: { opacity: fade } }, shown(step, t, page)),
      ),
      t < end ? pointer : null,
    ),
    h(Captions, {
      t,
      list: captions.map((entry) => [entry.from + 0.1, entry.to, texts[entry.caption]]),
    }),
    t >= end ? h(Closing, { t, at: end, total, line: closing }) : null,
    h(Audio, { src: staticFile("score.wav") }),
  );
}
