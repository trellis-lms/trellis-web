/**
 * Release check of a deployed web: its Content-Security-Policy must allow what the backend hands the
 * browser, the live connection and the picture links. A missing origin blocks them silently.
 *
 *   TRELLIS_LIVE_CHALLENGE_PUBLIC_URL=wss://... TRELLIS_S3_PUBLIC_ENDPOINT=https://... \
 *     node scripts/check-release.mjs <web url>
 *
 * The variables are the backend's own, so give it the values of the deployed backend.
 */
import { pathToFileURL } from "node:url";

const SIGN_IN_PATH = "/vi/login";
const POLICY_HEADER = "content-security-policy";

function directivesOf(policy) {
  return new Map(
    policy
      .split(";")
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );
}

/** Exact origins, `scheme:` and `scheme://*.domain`, the forms this app's policy is built from. */
function allows(sources, origin) {
  return sources.some((source) => {
    if (source === origin.protocol || source.replace(/\/$/, "") === origin.origin) return true;
    const [scheme, domain] = source.split("//*.");
    return domain !== undefined && scheme === origin.protocol && origin.host.endsWith(`.${domain}`);
  });
}

/** What is wrong with a policy for a backend that serves these addresses; empty when nothing is. */
export function releaseProblems({ webUrl, policy, liveUrl, storageUrl }) {
  if (!policy) return ["The page has no Content-Security-Policy header."];
  const directives = directivesOf(policy);
  const needs = [
    ["live connection", "TRELLIS_LIVE_ORIGINS", liveUrl, "wss:", ["connect-src"]],
    ["picture storage", "TRELLIS_MEDIA_ORIGINS", storageUrl, "https:", ["connect-src", "img-src"]],
  ];
  return needs.flatMap(([what, variable, address, secure, names]) => {
    const origin = new URL(address);
    const problems = names
      .filter((name) => !allows(directives.get(name) ?? [], origin))
      .map((name) => `${name} does not allow the ${what}: build the web with ${variable}=${origin.origin}.`);
    if (new URL(webUrl).protocol === "https:" && origin.protocol !== secure) {
      problems.push(`The ${what} is ${origin.origin}: a page on https can only use ${secure}//.`);
    }
    return problems;
  });
}

async function main() {
  const webUrl = process.argv[2];
  const liveUrl = process.env.TRELLIS_LIVE_CHALLENGE_PUBLIC_URL;
  const storageUrl = process.env.TRELLIS_S3_PUBLIC_ENDPOINT || process.env.TRELLIS_S3_ENDPOINT;
  if (!webUrl || !liveUrl || !storageUrl) {
    console.error(
      "Give the web address, and the deployed backend's TRELLIS_LIVE_CHALLENGE_PUBLIC_URL and " +
        "TRELLIS_S3_PUBLIC_ENDPOINT (or TRELLIS_S3_ENDPOINT).",
    );
    process.exit(1);
  }
  const response = await fetch(new URL(SIGN_IN_PATH, webUrl));
  if (!response.ok) throw new Error(`${response.url} answered ${response.status}.`);
  const policy = response.headers.get(POLICY_HEADER);
  const problems = releaseProblems({ webUrl: response.url, policy, liveUrl, storageUrl });
  if (problems.length > 0) {
    console.error(`Release check failed for ${webUrl}:\n`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(`Release check OK: ${webUrl} allows the live connection and the picture storage.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
