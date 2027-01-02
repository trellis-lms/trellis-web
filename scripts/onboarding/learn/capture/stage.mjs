/** A browser on the release build, signed in as a sample learner, with our drawn scene for YouTube. */
import { chromium } from "@playwright/test";
import { drawnYouTube } from "./youtube.mjs";

export const WEB = process.env.ONBOARDING_WEB_URL;
if (!WEB) throw new Error("ONBOARDING_WEB_URL is required.");
export const LEARNER = "lucas@example.test";
/** The sample account of the backend's `dev` profile. */
const PASSWORD = "student-dev";
export const VIDEO_ID = "trellisDay1";
export const LANGUAGE_CODES = ["en", "zh", "ja", "ko", "es", "vi", "ru", "fr", "de", "pt", "it"];

export async function open({
  viewport = { width: 1280, height: 720 },
  scale = 2,
  email = LEARNER,
  lang = "en",
  locale = "en-GB",
  timezoneId = "Europe/London",
} = {}) {
  const browser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  });
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    locale,
    timezoneId,
    colorScheme: "light",
    reducedMotion: "reduce",
    permissions: ["microphone"],
  });
  await drawnYouTube(context);
  const page = await context.newPage();
  await page.goto(`${WEB}/${lang}/login`, { waitUntil: "networkidle" });
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(PASSWORD);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.endsWith("/login"));
  return { browser, page };
}

/** The study screen of one language; `ids` maps a language to its transcript. */
export const studyUrl = (ids, code = "ja") =>
  `${WEB}/en/video/${VIDEO_ID}?transcript=${ids[code]}&track=${code}&translation=mt:${code === "en" ? "vi" : "en"}`;
