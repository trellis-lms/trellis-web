/**
 * Writes the served files of one film from its master: `node encode.mjs <master.mp4> <name> <width> <poster second>`
 * gives public/onboarding/<name>.{mp4,webm,jpg}, which name.mjs then renames. Uses the ffmpeg that ships with Remotion.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [master, name, width, posterSecond] = process.argv.slice(2);
if (!posterSecond) throw new Error("Usage: node encode.mjs <master> <name> <width> <poster second>");

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../public/onboarding");
const packages = join(HERE, "node_modules/@remotion");
const compositor = readdirSync(packages).find((entry) => entry.startsWith("compositor-"));
const TOOLS = join(packages, compositor);
const env = { ...process.env, DYLD_LIBRARY_PATH: TOOLS, LD_LIBRARY_PATH: TOOLS };
const run = (args) => execFileSync(join(TOOLS, "ffmpeg"), ["-v", "error", "-y", ...args], { env });

const scale = ["-vf", `scale=${width}:-2:flags=lanczos`];
mkdirSync(OUT, { recursive: true });
const target = (extension) => join(OUT, `${name}.${extension}`);
run([
  ...["-i", master, ...scale, "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-pix_fmt", "yuv420p"],
  ...["-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", target("mp4")],
]);
run([
  ...["-i", master, ...scale, "-c:v", "libvpx-vp9", "-crf", "39", "-b:v", "0", "-row-mt", "1"],
  ...["-deadline", "good", "-cpu-used", "1", "-c:a", "libopus", "-b:a", "72k", target("webm")],
]);
run(["-ss", posterSecond, "-i", master, ...scale, "-frames:v", "1", "-q:v", "4", target("jpg")]);
for (const extension of ["mp4", "webm", "jpg"])
  console.log(`${name}.${extension} ${(statSync(target(extension)).size / 1e6).toFixed(2)} MB`);
