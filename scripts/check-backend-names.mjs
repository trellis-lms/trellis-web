/**
 * The names this app sends to or waits for from the backend, compared with what the backend
 * publishes: permissions, problem codes, feature flags and API paths. The server sends them as plain
 * strings, so a name it never uses compiles, passes tests and silently does nothing.
 *
 *   node scripts/check-backend-names.mjs                    against the pinned schemaRevision
 *   node scripts/check-backend-names.mjs --deployed <sha>   release check: against what is deployed
 */
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "src");
const BACKEND = path.resolve(process.env.TRELLIS_BACKEND_DIR ?? path.join(ROOT, "../trellis-backend"));
const OPENAPI = "contracts/openapi/openapi.json";

// Mocks, fixtures and tests never reach the backend; generated code is the contract itself.
const SKIPPED = /(^|\/)(__tests__|__fixtures__|mocks|generated)\/|\.fixtures\.|\.test\./;
// Codes this app makes up itself: no response body, the BFF's proxy errors, and mock mode's expiry.
const WEB_CODES = /^(UNKNOWN|WEB_[A-Z_]+|TOKEN_EXPIRED)$/;
// The names problem codes are declared under. Other *_CODES hold enum values, typed by the contract.
const CODE_HOLDER = /(_ERRORS|_ERROR_CODES|_ERROR_MESSAGES|_CODE)$/;
const CODE_SHAPE = /^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;
// Where `shared/lib/featureFlags.ts` names flags; the `FeatureFlags` type is the contract's own.
const FLAG_HOLDERS = new Set(["DEFAULT_FEATURE_FLAGS", "AREA_SWITCHES"]);

function git(...args) {
  return execFileSync("git", args, { cwd: BACKEND, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

function contractAt(ref) {
  try {
    return git("show", `${ref}:${OPENAPI}`);
  } catch (cause) {
    throw new Error(`Cannot read ${OPENAPI} at ${ref} in ${BACKEND}. Fetch that backend commit first.`, {
      cause,
    });
  }
}

/** `/a/:id`, `/a/{id}` and `/a/${id}` are one shape. */
const pathShape = (value) =>
  value
    .split("?")[0]
    .replace(/:[A-Za-z]+|\{[^}]*\}/g, "{}")
    .replace(/\/$/, "");

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const used = { permission: new Map(), code: new Map(), flag: new Map(), path: new Map() };
const ownRoutes = new Set();

function record(kind, name, node, source, file) {
  if (used[kind].has(name)) return;
  const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
  used[kind].set(name, `${file}:${line + 1}`);
}

const isText = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);

/** Every code-like string below `node`; with `keys`, property names too (a code-to-message map). */
function codesIn(node, visit, keys) {
  if (isText(node) && CODE_SHAPE.test(node.text)) visit(node.text, node);
  if (
    keys &&
    ts.isPropertyAssignment(node) &&
    ts.isIdentifier(node.name) &&
    CODE_SHAPE.test(node.name.text)
  ) {
    visit(node.name.text, node.name);
  }
  ts.forEachChild(node, (child) => codesIn(child, visit, keys));
}

function scan(full) {
  const file = path.relative(ROOT, full);
  if (SKIPPED.test(file)) return;
  const route = /^src\/app(\/api\/.*)\/route\.ts$/.exec(file);
  if (route) ownRoutes.add(pathShape(route[1].replace(/\[[^\]]+\]/g, "{}")));
  const source = ts.createSourceFile(file, readFileSync(full, "utf8"), ts.ScriptTarget.Latest, true);
  const code = (name, node) => {
    if (!WEB_CODES.test(name)) record("code", name, node, source, file);
  };

  const walk = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      const name = node.name.text;
      if (name === "PERMISSIONS") {
        const collect = (child) => {
          if (isText(child)) record("permission", child.text, child, source, file);
          ts.forEachChild(child, collect);
        };
        collect(node.initializer);
      } else if (FLAG_HOLDERS.has(name)) {
        // Flags are named by the keys of the defaults and by the values of the area switches.
        const collect = (child) => {
          if (ts.isPropertyAssignment(child)) {
            const value = name === "AREA_SWITCHES" ? child.initializer : child.name;
            if (isText(value) || ts.isIdentifier(value)) record("flag", value.text, value, source, file);
          }
          ts.forEachChild(child, collect);
        };
        collect(node.initializer);
      } else {
        const isMessageMap = node.type?.getText(source) === "ErrorMessageMap";
        if (isMessageMap || CODE_HOLDER.test(name)) codesIn(node.initializer, code, isMessageMap);
      }
    }
    if (ts.isCallExpression(node) && node.expression.getText(source) === "useFeatureFlag") {
      const [argument] = node.arguments;
      if (argument && isText(argument)) record("flag", argument.text, argument, source, file);
    }
    if (ts.isCallExpression(node) && node.expression.getText(source) === "ApiError.is" && node.arguments[1]) {
      codesIn(node.arguments[1], code);
    }
    if (ts.isBinaryExpression(node) && /\.code$/.test(node.left.getText(source))) {
      codesIn(node.right, code);
    }
    if (isText(node) && node.text.startsWith("/api/")) {
      record("path", pathShape(node.text), node, source, file);
    }
    if (ts.isTemplateExpression(node) && node.head.text.startsWith("/api/")) {
      const text = node.head.text + node.templateSpans.map((span) => "{}" + span.literal.text).join("");
      record("path", pathShape(text), node, source, file);
    }
    ts.forEachChild(node, walk);
  };
  walk(source);
}

/** The names a contract lists; a kind it does not list is absent, as before the backend published it. */
function published(contract) {
  const document = JSON.parse(contract);
  const schemas = document.components.schemas;
  const lists = {
    permission: schemas.PermissionCode?.enum,
    code: schemas.ProblemCode?.enum,
    flag: schemas.ClientFeatureFlags && Object.keys(schemas.ClientFeatureFlags.properties),
    path: Object.keys(document.paths).map(pathShape),
  };
  return Object.fromEntries(
    Object.entries(lists)
      .filter(([, values]) => values)
      .map(([kind, values]) => [kind, new Set(values)]),
  );
}

function unknownNames(known) {
  // A constant may hold the address others are built on, or name one of this app's own route handlers.
  const paths = [...(known.path ?? []), ...ownRoutes];
  const isKnown = (kind, name) =>
    kind === "path"
      ? paths.some((path) => path === name || path.startsWith(`${name}/`))
      : known[kind].has(name);
  return Object.keys(known).flatMap((kind) =>
    [...used[kind]]
      .filter(([name]) => !isKnown(kind, name))
      .map(([name, where]) => `${kind} ${name} is not in the backend contract (${where})`),
  );
}

function isAncestor(older, newer) {
  try {
    git("merge-base", "--is-ancestor", older, newer);
    return true;
  } catch {
    return false;
  }
}

/** Says which side is behind when the deployed backend's REST contract is not the pinned one. */
function drift(pinned, deployed) {
  if (contractAt(pinned) === contractAt(deployed)) return [];
  const [from, to, verdict] = isAncestor(pinned, deployed)
    ? [pinned, deployed, "The web is BEHIND the deployed backend: re-pin schemaRevision and regenerate"]
    : isAncestor(deployed, pinned)
      ? [deployed, pinned, "The web is AHEAD of the deployed backend: deploy the backend first"]
      : [pinned, deployed, "The pinned and deployed backend have diverged: pin a commit of main"];
  const commits = git("log", "--oneline", `${from}..${to}`, "--", OPENAPI).trim();
  return [`${verdict}. Contract changes in between:\n${commits.replace(/^/gm, "      ")}`];
}

const { schemaRevision } = JSON.parse(readFileSync(path.join(ROOT, "scripts/contracts.json"), "utf8"));
const flag = process.argv.indexOf("--deployed");
const deployed = flag === -1 ? undefined : process.argv[flag + 1];
if (flag !== -1 && !deployed) throw new Error("--deployed needs the backend commit that is deployed.");

sourceFiles(SOURCE).forEach(scan);
// A pattern that stops matching must not turn the check into one that always passes.
for (const [kind, names] of Object.entries(used)) {
  if (names.size === 0) throw new Error(`Found no ${kind} names in src/: the check no longer reads them.`);
}

const target = deployed ?? schemaRevision;
const known = published(contractAt(target));
const unchecked = Object.keys(used).filter((kind) => !known[kind]);
const notice = `the backend contract at ${target} does not list ${unchecked.join(", ")} names`;
const problems = [...(deployed ? drift(schemaRevision, deployed) : []), ...unknownNames(known)];
// A release must not pass on names nobody compared; an older pin only says so until it moves.
if (deployed && unchecked.length > 0) problems.push(notice);
if (problems.length > 0) {
  console.error(`Backend names check failed against ${target}:\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
if (unchecked.length > 0) console.warn(`WARNING, NOT CHECKED: ${notice}. Re-pin to check them.`);
const counts = Object.keys(known).map((kind) => `${used[kind].size} ${kind}`);
console.log(`Backend names OK against ${target}: ${counts.join(", ")} names.`);
