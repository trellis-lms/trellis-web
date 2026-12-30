import { createElement as h } from "react";
import { Composition, registerRoot } from "remotion";
import { Film, SIZE } from "./Film.js";
import { FPS, timeline } from "./timeline.js";

registerRoot(function Root() {
  return h(Composition, {
    id: "teacher",
    component: Film,
    width: SIZE.width,
    height: SIZE.height,
    fps: FPS,
    durationInFrames: 1,
    defaultProps: { steps: [], viewport: { width: 1, height: 1 }, captions: {}, groups: {}, closing: "" },
    calculateMetadata: ({ props }) => ({
      durationInFrames: Math.round(timeline(props.steps, props.groups).total * FPS),
    }),
  });
});
