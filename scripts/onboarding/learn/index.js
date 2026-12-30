import React from "react";
import { Composition, registerRoot } from "remotion";
import { FILM, Film } from "./Film.js";

const composition = (id, component, { fps, frames, width, height }) =>
  React.createElement(Composition, { key: id, id, component, durationInFrames: frames, fps, width, height });

registerRoot(() => React.createElement(React.Fragment, null, composition("learn", Film, FILM)));
