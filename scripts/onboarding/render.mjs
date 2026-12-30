/**
 * Renders one film master: `node render.mjs <learn|teacher> <pictures dir> <out.mp4>`. The pictures
 * dir holds the captured screens and `score.wav`. One render at a time.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { chromium } from "@playwright/test";
import { teacherProps } from "./teacher/props.mjs";

const CONCURRENCY = 3;
const [id, pictures, out] = process.argv.slice(2);
if (!id || !pictures || !out) throw new Error("Usage: node render.mjs <film> <pictures dir> <out.mp4>");

const HERE = dirname(fileURLToPath(import.meta.url));
const isTeacher = id === "teacher";
const serveUrl = await bundle({
  entryPoint: join(HERE, isTeacher ? "teacher/index.js" : "learn/index.js"),
  publicDir: pictures,
});
// Playwright's browser, so nothing else is downloaded.
const browserExecutable = chromium.executablePath();
const inputProps = isTeacher ? teacherProps(JSON.parse(readFileSync(join(pictures, "teacher.json")))) : {};
const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
await renderMedia({
  serveUrl,
  composition,
  inputProps,
  browserExecutable,
  codec: "h264",
  crf: 18,
  audioBitrate: "192k",
  concurrency: CONCURRENCY,
  outputLocation: out,
});
