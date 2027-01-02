/**
 * "Learn from a video": one story on genuine screens of the web app. Every picture is the whole page of a
 * 16:9 desktop window, shown still and edge to edge; short dissolves join the steps.
 */
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LANGUAGES } from "./languages.js";
import { CUES, FPS } from "./timeline.js";

export const FILM = { fps: FPS, frames: Math.round(CUES.total * FPS), width: 1920, height: 1080 };

export const h = React.createElement;
const FONT = '"Helvetica Neue", "Hiragino Sans", "PingFang SC", "Apple SD Gothic Neo", sans-serif';
const BRAND = "#3b4fd8";
const INK = "#14161f";
/** The recorded window in CSS px; everything drawn over a picture is placed in these. */
export const PAGE = { w: 1280, h: 720 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const inOut = Easing.bezier(0.45, 0, 0.25, 1);
export const ease = (t, from, to, a = 0, b = 1, easing = inOut) =>
  interpolate(t, [from, to], [a, b], { ...clamp, easing });

export const picture = (name, style) =>
  h(Img, {
    key: name,
    src: staticFile(name),
    style: { position: "absolute", left: 0, top: 0, width: PAGE.w, height: PAGE.h, ...style },
  });

/** Screens stacked in the order they arrive; each fades in over the one before. */
export function states(t, list) {
  let current = 0;
  for (let i = 1; i < list.length; i++) if (t >= list[i][0]) current = i;
  const [at, name, fade = 0.25] = list[current];
  const p = current === 0 ? 1 : ease(t, at, at + fade, 0, 1, Easing.linear);
  return [p < 1 ? picture(list[current - 1][1]) : null, picture(name, { opacity: p })];
}

export function cursor(t, keys, clicks) {
  if (t < keys[0][0]) return null;
  let [, x, y] = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const [at, nx, ny] = keys[i];
    const from = Math.max(keys[i - 1][0], at - 0.7);
    if (t > from) {
      const p = ease(t, from, at);
      x += (nx - x) * p;
      y += (ny - y) * p;
    }
  }
  const pressed = clicks.some((at) => t >= at && t < at + 0.14);
  return h(
    React.Fragment,
    { key: "cursor" },
    clicks.map((at) => {
      const p = (t - at) / 0.45;
      if (p <= 0 || p >= 1) return null;
      const r = 4 + 20 * Easing.out(Easing.quad)(p);
      return h("div", {
        key: at,
        style: {
          position: "absolute",
          left: x - r,
          top: y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          border: `2px solid ${BRAND}`,
          opacity: 1 - p,
        },
      });
    }),
    h(
      "svg",
      {
        width: 20,
        height: 20,
        viewBox: "0 0 24 24",
        style: {
          position: "absolute",
          left: x - 3,
          top: y - 2,
          opacity: ease(t, keys[0][0], keys[0][0] + 0.25),
          transform: `scale(${pressed ? 0.85 : 1})`,
          filter: "drop-shadow(0 1px 2px rgba(0,0,0,.35))",
        },
      },
      h("path", {
        d: "M4 2l16 11-7 1.2 4 7-3 1.6-4-7.2-6 4.8z",
        fill: "#111",
        stroke: "#fff",
        strokeWidth: 1.6,
      }),
    ),
  );
}

/** White over text already on the recorded screen, drawn back so the text appears as if typed. */
function reveal(t, from, to, box) {
  const p = ease(t, from, to, 0, 1, Easing.linear);
  if (p >= 1) return null;
  return h("div", {
    key: `reveal${box.x}`,
    style: {
      position: "absolute",
      left: box.x + box.w * p,
      top: box.y,
      width: box.w * (1 - p),
      height: box.h,
      background: "#fff",
    },
  });
}

/* The screens. Every `draw` gets the film time. */
const PASTE = CUES.paste;
const T = CUES.transcript;
const L = CUES.glide;
const S = CUES.sentence;
const W = CUES.word;
const H = CUES.shadow;
const D = CUES.dictation;
const Q = CUES.quiz;
const R = CUES.review;
const M = CUES.mistakes;
const K = CUES.streak;

/** The study screen turns over to each of the eleven languages in turn. */
const FIRST_LANGUAGE = 1.2;
const PER_LANGUAGE = 0.85;
const LANGUAGE_STATES = LANGUAGES.map(({ code }, i) => [
  i === 0 ? 0 : L + FIRST_LANGUAGE + (i - 1) * PER_LANGUAGE,
  `lang-${code}.png`,
  0.2,
]);

const SCENES = [
  {
    at: PASTE,
    draw: (t) => {
      const typed = Math.round(ease(t, 1.3, 2.8, 0, 14, Easing.linear));
      return [
        picture(`paste${typed}.png`),
        t >= CUES.click && t < CUES.click + 0.16
          ? h("div", {
              key: "press",
              style: {
                position: "absolute",
                left: 478,
                top: 480,
                width: 147,
                height: 35,
                borderRadius: 8,
                background: "rgba(0,0,40,.25)",
              },
            })
          : null,
        cursor(
          t,
          [
            [2.7, 720, 540],
            [3.4, 551, 497],
          ],
          [CUES.click],
        ),
      ];
    },
  },
  { at: T, draw: () => picture("study.png") },
  { at: L, draw: (t) => states(t, LANGUAGE_STATES) },
  {
    at: S,
    draw: (t) => [
      ...states(t, [
        [0, "reading.png"],
        [S + 4.0, "loop.png", 0.3],
        [S + 4.7, "speed.png", 0.2],
        [S + 5.7, "slow.png", 0.2],
      ]),
      cursor(
        t,
        [
          [S + 3.3, 700, 660],
          [S + 4.0, 593, 582],
          [S + 4.7, 366, 582],
          [S + 5.6, 378, 553],
        ],
        [S + 3.95, S + 4.65, S + 5.65],
      ),
    ],
  },
  {
    at: W,
    draw: (t) => [
      ...states(t, [
        [0, "study.png"],
        [W + 1.2, "word1.png", 0.25],
        [W + 3.45, "word2.png", 0.2],
      ]),
      t >= W + 1.2 && t < W + 2.7 ? reveal(t, W + 2.0, W + 2.6, { x: 759, y: 470, w: 36, h: 18 }) : null,
      cursor(
        t,
        [
          [W + 0.3, 900, 280],
          [W + 1.0, 1025, 350],
          [W + 2.2, 890, 483],
          [W + 3.3, 800, 521],
        ],
        [W + 1.05, W + 3.35],
      ),
    ],
  },
  { at: W + 4.5, draw: () => picture("words.png") },
  {
    at: H,
    draw: (t) => [
      ...states(t, [
        [0, "sh-repeat.png"],
        [H + 1.8, "sh-recording.png", 0.2],
        [H + 3.0, "sh-recorded.png", 0.2],
        [H + 3.9, "sh-compare.png", 0.35],
      ]),
      cursor(
        t,
        [
          [H + 1.0, 1150, 640],
          [H + 1.7, 1020, 540],
          [H + 3.8, 893, 580],
          [H + 5.1, 1153, 621],
        ],
        [H + 1.75, H + 2.95, H + 3.85, H + 5.2],
      ),
    ],
  },
  {
    at: D,
    draw: (t) => [
      ...states(t, [
        [0, "di0.png"],
        [D + 1.3, "di1.png", 0.1],
        [D + 3.5, "di2.png", 0.35],
      ]),
      t >= D + 1.3 && t < D + 3.5 ? reveal(t, D + 1.45, D + 2.7, { x: 822, y: 487, w: 118, h: 20 }) : null,
      t < D + 3.5
        ? cursor(
            t,
            [
              [D + 0.7, 1100, 640],
              [D + 1.25, 960, 505],
              [D + 3.3, 852, 584],
            ],
            [D + 1.25, D + 3.4],
          )
        : null,
    ],
  },
  {
    at: Q,
    draw: (t) => [
      ...states(t, [
        [0, "cl0.png"],
        [Q + 0.9, "cl1.png", 0.5],
        [Q + 2.4, "cl2.png", 0.3],
      ]),
      cursor(
        t,
        [
          [Q + 1.2, 1150, 620],
          [Q + 2.2, 1002, 502],
        ],
        [Q + 2.3],
      ),
    ],
  },
  {
    at: R,
    draw: (t) => [
      ...states(t, [
        [0, "card-front.png"],
        [R + 2.5, "card-back.png", 0.35],
      ]),
      cursor(
        t,
        [
          [R + 1.4, 980, 660],
          [R + 2.3, 780, 596],
          [R + 4.2, 800, 540],
          [R + 4.9, 880, 606],
        ],
        [R + 2.4, R + 5.0],
      ),
    ],
  },
  { at: M, draw: () => picture("mistakes.png") },
  { at: K, draw: () => picture("home.png") },
];

/** One whole recorded window, filling the frame. */
function Screen({ scene, t }) {
  return h(
    "div",
    {
      style: {
        position: "absolute",
        left: 0,
        top: 0,
        width: PAGE.w,
        height: PAGE.h,
        transformOrigin: "0 0",
        transform: `scale(${FILM.width / PAGE.w})`,
      },
    },
    scene.draw(t),
  );
}

/* One small label per chapter: [from, to, text]. All sit in the same corner, under the page's content. */
const CAPTIONS = [
  [0.2, T, "Paste a video link"],
  [T, L, "The transcript appears"],
  [L, S, "Study in 11 languages"],
  [S, S + 3.0, "Readings and translation"],
  [S + 3.0, W, "Loop it, slow it down"],
  [W, H, "Tap a word, save it"],
  [H, D, "Shadow the speaker"],
  [D, Q, "Type what you hear"],
  [Q, R, "Fill in the blanks"],
  [R, M, "Your saved word returns"],
  [M, K, "Missed lines come back"],
  [K, CUES.end, "Keep your streak going"],
  [CUES.end, CUES.total + 1, "Learn from real videos."],
];

function Labels({ t, captions, font }) {
  return captions.map(([from, to, text]) => {
    if (t < from || t >= to) return null;
    const p = Math.min(ease(t, from, from + 0.35), ease(t, to - 0.25, to, 1, 0));
    return h(
      "div",
      {
        key: text,
        style: {
          position: "absolute",
          right: 24,
          bottom: 4,
          borderRadius: 14,
          padding: "2px 18px",
          background: INK,
          color: "#fff",
          fontFamily: font,
          fontSize: 34,
          fontWeight: 700,
          lineHeight: "44px",
          whiteSpace: "nowrap",
          opacity: p,
        },
      },
      text,
    );
  });
}

/** Scenes joined by short dissolves, their chapter labels and the score; every film of this look is one. */
export function Story({ scenes, captions, font = FONT }) {
  const t = useCurrentFrame() / FPS;
  let i = 0;
  for (let k = 1; k < scenes.length; k++) if (t >= scenes[k].at) i = k;
  const scene = scenes[i];
  const p = i === 0 ? 1 : ease(t, scene.at, scene.at + 0.4, 0, 1, Easing.linear);
  return h(
    AbsoluteFill,
    { style: { overflow: "hidden", background: "#fff" } },
    p < 1 ? h(AbsoluteFill, { key: i - 1 }, h(Screen, { scene: scenes[i - 1], t })) : null,
    h(AbsoluteFill, { key: i, style: { opacity: p } }, h(Screen, { scene, t })),
    h(Labels, { t, captions, font }),
    h(Audio, { src: staticFile("score.wav") }),
  );
}

export const Film = () => h(Story, { scenes: SCENES, captions: CAPTIONS });
