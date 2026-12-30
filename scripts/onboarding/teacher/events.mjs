/** `node events.mjs <pictures dir>` writes `events.json` there, for the score. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { teacherProps } from "./props.mjs";
import { scoreEvents, timeline } from "./timeline.js";

const pictures = process.argv[2];
const { steps, groups } = teacherProps(JSON.parse(readFileSync(join(pictures, "teacher.json"))));
writeFileSync(join(pictures, "events.json"), JSON.stringify(scoreEvents(timeline(steps, groups))));
