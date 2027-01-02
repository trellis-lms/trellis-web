import React from "react";
import { Composition, registerRoot } from "remotion";
import { FILM, Film } from "./Film.js";

const { fps, frames, width, height } = FILM;

registerRoot(() =>
  React.createElement(Composition, {
    id: "review",
    component: Film,
    defaultProps: { points: {} },
    durationInFrames: frames,
    fps,
    width,
    height,
  }),
);
