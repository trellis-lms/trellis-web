import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Read the backend-owned REST types at the pinned commit until the contracts package is released.
const backend = process.env.TRELLIS_BACKEND_DIR
  ? pathToFileURL(resolve(process.env.TRELLIS_BACKEND_DIR) + "/")
  : new URL("../../trellis-backend/", import.meta.url);
const { schemaRevision } = JSON.parse(await readFile(new URL("./contracts.json", import.meta.url), "utf8"));
if (!/^[a-f0-9]{40}$/.test(schemaRevision)) throw new Error("Pin schemaRevision to a full commit SHA.");

function readPinnedContract(path) {
  try {
    return execFileSync("git", ["show", schemaRevision + ":" + path], {
      cwd: backend,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
  } catch (cause) {
    throw new Error(
      "Cannot read " +
        path +
        " at schemaRevision " +
        schemaRevision +
        " in " +
        fileURLToPath(backend) +
        ". Fetch the pinned backend commit before generating contracts.",
      { cause },
    );
  }
}

const restTypes = readPinnedContract("contracts/packages/npm/src/openapi.ts");
// The committed snapshot lets web type-check REST consumers before the contracts package ships.
const snapshot = new URL("../src/shared/api/generated/openapi.ts", import.meta.url);
if (process.argv.includes("--check")) {
  if ((await readFile(snapshot, "utf8")) !== restTypes) throw new Error("Stale REST types");
} else {
  await writeFile(snapshot, restTypes);
}
