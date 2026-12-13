import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
const env = process.env;
const { schemaRevision, schemaRepository } = JSON.parse(
  await readFile(new URL("./contracts.json", import.meta.url), "utf8"),
);
if (!/^[a-f0-9]{40}$/.test(schemaRevision)) throw new Error("Pin schemaRevision to a full commit SHA.");
if (!env.TRELLIS_BACKEND_DIR) throw new Error("Set TRELLIS_BACKEND_DIR to the contract input directory.");
const repository = env.TRELLIS_CONTRACTS_REPOSITORY ?? schemaRepository;
if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error("Invalid backend GitHub repository.");
// CI uses a dedicated temporary checkout; the generator reads blobs directly from this commit.
await mkdir(env.TRELLIS_BACKEND_DIR, { recursive: true });
function git(...args) {
  execFileSync("git", args, { cwd: env.TRELLIS_BACKEND_DIR, stdio: "inherit" });
}
git("init", "--quiet");
git("fetch", "--depth=1", "https://github.com/" + repository + ".git", schemaRevision);
git(
  "restore",
  "--source=" + schemaRevision,
  "--worktree",
  "contracts/codegen/typescript/package.json",
  "contracts/codegen/typescript/pnpm-lock.yaml",
);
