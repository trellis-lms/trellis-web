/** Every screen of the landscape learning film, into the given directory. Run on a fresh story. */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { LANGUAGES } from "../languages.js";
import { button, practise, pronunciationOn } from "./practice.mjs";
import { LANGUAGE_CODES, WEB, open, studyUrl } from "./stage.mjs";
import { onlyTheSavedWord, transcriptIds } from "./story.mjs";

const OUT = process.argv[2];
/** The language names take the side menu's place; the app has no such list of its own. */
const NAMES_WIDTH = 152;
mkdirSync(OUT, { recursive: true });
const ids = transcriptIds();
const shooter =
  (page) =>
  async (name, pause = 900) => {
    await page.waitForTimeout(pause);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT, `${name}.png`) });
  };

/** One signed-in browser per part, so no screen setting carries over to the next. */
async function part(work) {
  const { browser, page } = await open();
  await work(page, shooter(page));
  await browser.close();
}

// The link typed into the library a piece at a time.
await part(async (page) => {
  await page.goto(`${WEB}/en/video`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.locator("form").getByRole("combobox").first().click();
  await page.getByRole("option", { name: /^Japanese/ }).click();
  await page.evaluate(() => {
    document.activeElement.blur();
    window.scrollTo(0, 0);
    for (const element of document.querySelectorAll("*")) if (element.scrollTop) element.scrollTop = 0;
  });
  await page.mouse.move(640, 500);
  // Far enough that the whole first card is in view.
  await page.mouse.wheel(0, 104);
  await page.waitForTimeout(900);
  const link = "https://youtu.be/trellisDay1";
  const input = page.locator("form input").first();
  for (let i = 0; i <= 14; i++) {
    await input.fill(link.slice(0, Math.round((link.length * i) / 14)));
    await page.mouse.move(0, 0);
    await page.screenshot({ path: join(OUT, `paste${i}.png`) });
  }
});

// The same study screen in each language, with the eleven names where the side menu was.
await part(async (page, shot) => {
  for (const [at, code] of LANGUAGE_CODES.entries()) {
    await page.goto(studyUrl(ids, code), { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    if (code === "zh" || code === "ja") await pronunciationOn(page);
    await page.locator("aside").evaluate(
      (side, { names, current, width }) => {
        side.style.width = side.style.minWidth = side.style.flexBasis = `${width}px`;
        const column =
          "display:flex;flex-direction:column;justify-content:center;gap:6px;height:100%;padding:0 8px";
        const row = "padding:10px 14px;border-radius:10px;font-size:17px;font-weight:600;line-height:24px";
        side.innerHTML = `<div style="${column}">${names
          .map(
            (name, i) =>
              `<div style="${row};${i === current ? "background:#3b4fd9;color:#fff" : "color:#1c1f26"}">${name}</div>`,
          )
          .join("")}</div>`;
      },
      { names: LANGUAGES.map((l) => l.name), current: at, width: NAMES_WIDTH },
    );
    await shot(`lang-${code}`, 600);
  }
});

// Readings, looping and a slower speed.
await part(async (page, shot) => {
  await page.goto(studyUrl(ids), { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await pronunciationOn(page);
  await shot("reading");
  await button(page, /Loop line/).click();
  await shot("loop");
  await page.getByText("1x", { exact: true }).first().click();
  await shot("speed");
  await page.getByRole("option", { name: /0\.75/ }).first().click();
  await shot("slow");
});

// Save a word, then practise.
await part(async (page, shot) => {
  await page.goto(studyUrl(ids), { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await shot("study");
  await page
    .getByRole("button", { name: /喫茶店/ })
    .first()
    .click();
  await page.getByText("Your meaning").first().waitFor();
  // There is no dictionary yet, and the line saying so is left out of the picture.
  await page.getByText(/^No dictionary yet/).evaluate((e) => (e.style.display = "none"));
  await page.getByRole("textbox", { name: /meaning/i }).fill("café");
  await shot("word1");
  await button(page, /^Save word$/).click();
  await page.waitForTimeout(1500);
  await shot("word2");
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: /Words/ }).click();
  await shot("words");
  await page.goto(studyUrl(ids), { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await practise(page, shot);
});

// What the practice leaves behind: the mistake, the streak and the card of the saved word.
await part(async (page, shot) => {
  await page.goto(`${WEB}/en/learn/mistakes`, { waitUntil: "networkidle" });
  await shot("mistakes", 1200);
  await page.goto(`${WEB}/en/learn`, { waitUntil: "networkidle" });
  // Far enough down that the card with the streak is whole.
  const today = page.getByText(/day study streak/).locator("xpath=ancestor::*[contains(@class,'border')][1]");
  await today.waitFor();
  const below = await today.evaluate((card) => card.getBoundingClientRect().bottom - innerHeight + 24);
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, Math.max(0, below));
  await shot("home", 1200);
  await onlyTheSavedWord(async () => {
    await page.goto(`${WEB}/en/learn/review`, { waitUntil: "networkidle" });
    await page
      .getByRole("link", { name: "Start review" })
      .or(page.getByRole("button", { name: "Start review" }))
      .first()
      .click();
    await page.waitForURL(/session/);
    const show = button(page, /Show answer|Flip|Reveal/i);
    await show.waitFor();
    await shot("card-front", 1200);
    await show.click();
    await shot("card-back", 1200);
  });
});
