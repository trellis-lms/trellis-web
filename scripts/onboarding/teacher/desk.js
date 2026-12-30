/** The paper desk of the teacher film. */
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, interpolateColors, staticFile } from "remotion";

const h = React.createElement;
const FONT = '"Helvetica Neue", "Hiragino Sans", "PingFang SC", "Apple SD Gothic Neo", sans-serif';
const BRAND = "#3b4fd8";
const INK = "#14161f";
/** The window every screen is shown in; the paper stays visible around it. */
const VIEW = { x: 256, y: 168, w: 1408, h: 880 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };
const inOut = Easing.bezier(0.45, 0, 0.25, 1);
export const ease = (t, from, to, a = 0, b = 1, easing = inOut) =>
  interpolate(t, [from, to], [a, b], { ...clamp, easing });

export function camera(t, first, moves) {
  let pose = first;
  for (const [start, duration, next] of moves) {
    if (t <= start) break;
    const p = ease(t, start, start + duration);
    pose = {
      fx: pose.fx + (next.fx - pose.fx) * p,
      fy: pose.fy + (next.fy - pose.fy) * p,
      z: pose.z * (next.z / pose.z) ** p,
    };
  }
  return pose;
}

/** Page position inside the window, clamped so the window never shows past the page. */
export function place(page, { fx, fy, z }) {
  const axis = (focus, size, view) =>
    size * z > view ? Math.min(size - view / 2 / z, Math.max(view / 2 / z, focus)) : size / 2;
  return { x: VIEW.w / 2 - axis(fx, page.w, VIEW.w) * z, y: VIEW.h / 2 - axis(fy, page.h, VIEW.h) * z, z };
}

export const picture = (name, page, style) =>
  h(Img, {
    key: name,
    src: staticFile(name),
    style: { position: "absolute", left: 0, top: 0, width: page.w, height: page.h, ...style },
  });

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

export function Captions({ t, list }) {
  return list.map(([from, to, text]) => {
    if (t < from || t >= to) return null;
    const p = Math.min(ease(t, from, from + 0.4), ease(t, to - 0.3, to, 1, 0));
    return h(
      "div",
      {
        key: text,
        style: {
          position: "absolute",
          left: 0,
          right: 0,
          top: 44,
          display: "flex",
          justifyContent: "center",
          opacity: p,
          transform: `translateY(${10 * (1 - p)}px)`,
        },
      },
      h(
        "div",
        {
          style: {
            fontFamily: FONT,
            fontSize: 62,
            fontWeight: 800,
            color: INK,
            lineHeight: "78px",
            borderBottom: `6px solid ${BRAND}`,
            paddingBottom: 2,
          },
        },
        text
          .split(/<\/?em>/)
          .map((part, i) => h("span", { key: i, style: i % 2 ? { color: BRAND } : null }, part)),
      ),
    );
  });
}

/* A warm desk: ruled paper and pale letters of the study languages, which hardly move. */
const LETTERS = [
  ["A", 70, 190, 150, -8],
  ["あ", 1760, 130, 130, 10],
  ["中", 60, 760, 140, 6],
  ["한", 1750, 420, 130, -6],
  ["ñ", 150, 470, 120, 9],
  ["Я", 1780, 740, 140, 7],
  ["ơ", 90, 990, 110, -10],
  ["é", 1720, 990, 130, -7],
  ["ü", 330, 70, 100, 8],
  ["ç", 1520, 60, 100, -9],
  ["à", 1840, 590, 90, 4],
];
export function Paper({ t, tints }) {
  const times = tints.flatMap(([at], i) => (i === 0 ? [at] : [at - 0.001, at + 0.8]));
  const colors = tints.flatMap(([, color], i) => (i === 0 ? [color] : [tints[i - 1][1], color]));
  return h(
    AbsoluteFill,
    { style: { background: interpolateColors(t, times, colors) } },
    h(AbsoluteFill, {
      style: {
        backgroundImage:
          "repeating-linear-gradient(to bottom, transparent 0 55px, rgba(59,79,216,.085) 55px 57px)",
      },
    }),
    h(AbsoluteFill, {
      style: {
        background: "radial-gradient(ellipse at 50% 42%, rgba(255,255,255,.75) 0%, rgba(255,255,255,0) 62%)",
      },
    }),
    LETTERS.map(([letter, x, y, size, turn], i) =>
      h(
        "div",
        {
          key: letter,
          style: {
            position: "absolute",
            left: x,
            top: y,
            fontFamily: FONT,
            fontSize: size,
            fontWeight: 700,
            lineHeight: 1,
            color: "rgba(59,79,216,.11)",
            transform: `translate(-50%, -50%) translateY(${5 * Math.sin(t * 0.35 + i)}px) rotate(${turn}deg)`,
          },
        },
        letter,
      ),
    ),
  );
}

export function Closing({ t, at, total, line }) {
  const p = Math.min(
    ease(t, at, at + 0.5, 0, 1, Easing.out(Easing.cubic)),
    ease(t, total - 0.8, total - 0.05, 1, 0),
  );
  return h(
    "div",
    {
      style: {
        position: "absolute",
        left: 0,
        right: 0,
        top: 954,
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 58,
        fontWeight: 800,
        lineHeight: "80px",
        color: INK,
        opacity: p,
        transform: `translateY(${14 * (1 - ease(t, at, at + 0.5))}px)`,
      },
    },
    line,
  );
}
