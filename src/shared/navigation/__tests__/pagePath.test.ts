import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { attachablePagePath } from "../pagePath";

const PAGES_ROOT = path.resolve(import.meta.dirname, "../../../app/[locale]");
const MAX = 500;
/** A value an address carries that must never leave with a report. */
const SECRET = "s3cretvalue";
/**
 * Page folders whose address is secret. A new page with a `[code]`-like parameter, or a new account
 * link, fails here until `SECRET_ADDRESS_PREFIXES` covers it.
 */
const SECRET_PAGE =
  /(\[code\]|\[token\]|\[invite|\/live-challenges\/|\/(verify-email|reset-password|forgot-password|link-account)$)/;

function pagePatterns(dir: string, segments: readonly string[] = []): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      const isGroup = entry.name.startsWith("(");
      return pagePatterns(path.join(dir, entry.name), isGroup ? segments : [...segments, entry.name]);
    }
    return entry.name === "page.tsx" ? [`/${segments.join("/")}`] : [];
  });
}

const fill = (pattern: string) => pattern.replace(/\[[^\]]+\]/g, SECRET);

describe("the page attached to feedback", () => {
  const secretPages = pagePatterns(PAGES_ROOT).filter((pattern) => SECRET_PAGE.test(pattern));

  it("is never a page whose address carries a secret", () => {
    expect(secretPages.length).toBeGreaterThanOrEqual(8);
    expect(secretPages.filter((pattern) => attachablePagePath(fill(pattern), MAX) !== null)).toEqual([]);
  });
});
