import { writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { ADMINISTRATOR } from "../../data/navigation";
import { EVIDENCE_DIR, LEARNERS, TEACHER, type Account } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { englishSentences, hostileIn, screenTexts, untranslated, watchErrors } from "../../utils/hostile";
import { signInByScreen } from "../../utils/release";

/**
 * Every screen a role can walk to by links, in each language: no identifier, code or hole on it, no English
 * wording of the app on a Vietnamese or Chinese screen, and no console error. The walk starts at the home
 * and follows links, opening one screen per address shape, on the data the earlier specs of the run left.
 */
const LOCALES = ["en", "vi", "zh"] as const;
const SIGNED_OUT = [
  "/",
  "/about",
  "/privacy",
  "/terms",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/video",
];
const ROLES: readonly { role: string; account?: Account; starts: readonly string[] }[] = [
  { role: "visitor", starts: SIGNED_OUT },
  { role: "learner", account: LEARNERS[0], starts: ["/learn", "/account", "/notifications", "/video"] },
  { role: "teacher", account: TEACHER, starts: ["/studio/home", "/account", "/notifications"] },
  { role: "administrator", account: ADMINISTRATOR, starts: ["/admin", "/admin/feedback", "/admin/users"] },
];
/** English that is content, not the app's wording: the home page's sample lesson and words of a stored transcript and of seeded exams. */
const CONTENT_WORDS = new Set(["What", "points", "Right", "Welcome", "True", "False"]);
const MOST_SCREENS = 90;
const SETTLE_MS = 1_200;

/** One screen per shape: ids, codes and video keys differ, the screen does not. */
const shapeOf = (target: string) => {
  const [pathname = "", query = ""] = target.split("?");
  const shape = pathname
    .replace(/\/\d+(?=\/|$)/g, "/N")
    .replace(/\/(video|t)\/(?!public|library)[^/]+/, "/$1/X");
  const names = [...new URLSearchParams(query)].map(([name, value]) =>
    /tab|view|step/.test(name) ? `${name}=${value}` : name,
  );
  return `${shape}?${names.sort().join("&")}`;
};

const linksOf = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
      .filter((a) => a.origin === location.origin && !/^\/(api|_next)\//.test(a.pathname))
      .map((a) => (a.pathname.replace(/^\/(vi|en|zh)(?=\/|$)/, "") || "/") + a.search),
  );

test.skip(!REAL_BACKEND, "Needs a real backend.");

for (const { role, account, starts } of ROLES) {
  test(`no screen of the ${role} shows machine text or an untranslated wording`, async ({ page }) => {
    test.skip(role !== "visitor" && !account?.password, `No ${role} account in the environment.`);
    test.setTimeout(20 * 60_000);
    const errors: string[] = [];
    let current = "sign-in";
    if (account) await signInByScreen(page, account);
    watchErrors(page, errors, () => current);

    const findings: Record<string, string>[] = [];
    const review = new Set<string>();
    const queue = [...starts];
    const shapes = new Set(queue.map(shapeOf));
    for (const locale of LOCALES) {
      const foreign = locale === "en" ? new Set<string>() : untranslated(locale);
      // The walk is made once, in English; the other languages open what it found.
      for (const target of queue) {
        current = `/${locale}${target === "/" ? "" : target}`;
        await test.step(current, async () => {
          await page.goto(current);
          await page.locator("main").last().waitFor();
          // The notification stream stays open, so the network never goes idle.
          await page.waitForTimeout(SETTLE_MS);
          const texts = await screenTexts(page);
          for (const text of hostileIn(texts)) findings.push({ screen: current, kind: "machine text", text });
          for (const text of new Set(texts.filter((line) => foreign.has(line) && !CONTENT_WORDS.has(line))))
            findings.push({ screen: current, kind: "English wording", text });
          if (locale !== "en") for (const text of englishSentences(texts)) review.add(`${current}: ${text}`);
          if (locale !== "en" || !account) return;
          for (const link of await linksOf(page)) {
            const shape = shapeOf(link);
            if (shapes.has(shape) || queue.length >= MOST_SCREENS || /^\/(login|register)/.test(link))
              continue;
            shapes.add(shape);
            queue.push(link);
          }
        });
      }
    }
    const report = { opened: queue, findings, errors, englishSentencesToRead: [...review] };
    const file = `sweep-${role}.json`;
    writeFileSync(
      EVIDENCE_DIR ? path.join(EVIDENCE_DIR, file) : test.info().outputPath(file),
      JSON.stringify(report, null, 1),
    );
    expect.soft(findings, "screens with text a person should not see").toEqual([]);
    expect(errors, "console errors").toEqual([]);
  });
}
