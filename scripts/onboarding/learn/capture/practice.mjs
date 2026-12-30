/** The steps through the practice tab. */
export const button = (page, name) => page.getByRole("button", { name }).first();

export async function pickExercise(page, name) {
  await page
    .getByRole("combobox")
    .filter({ hasText: /Listen|Shadow|Dictation|Fill|Saved/ })
    .first()
    .click();
  await page.getByRole("option", { name }).first().click();
  await page.waitForTimeout(600);
}

export async function goToSentence(page, wanted) {
  for (let i = 0; i < 12; i++) {
    const text = await page
      .getByText(/Sentence \d\/6/)
      .first()
      .innerText();
    const at = Number(text.match(/(\d)\/6/)[1]);
    if (at === wanted) return;
    await button(page, at < wanted ? /Next sentence|^Next/ : /Previous/).click();
    await page.waitForTimeout(400);
  }
  throw new Error(`Sentence ${wanted} was not reached.`);
}

/** One shadowing round; `shot` is called on the pictures the film shows, when given. */
export async function shadow(page, shot) {
  await button(page, /2\. Repeat/).click();
  await shot?.("sh-repeat");
  await button(page, /^Record/).click();
  await page.waitForTimeout(2200);
  await shot?.("sh-recording");
  const stop = page.getByRole("button", { name: /Stop/ });
  if (await stop.count()) await stop.first().click();
  else await button(page, /^Record/).click();
  await page.waitForTimeout(700);
  await shot?.("sh-recorded");
  await button(page, /Go to compare/).click();
  await page.waitForTimeout(500);
  await shot?.("sh-compare");
  await button(page, /^Good$/).click();
  await page.waitForTimeout(900);
}

/** Shadowing, dictation with a part missed, and filled blanks, in that order. */
export async function practise(page, shot) {
  await page.getByRole("tab", { name: "Practice" }).click();
  await page.waitForTimeout(800);
  await pickExercise(page, /Shadowing/);
  for (const sentence of [3, 4, 5]) {
    await goToSentence(page, sentence);
    await shadow(page);
  }
  await goToSentence(page, 1);
  await shadow(page, shot);

  await pickExercise(page, /Dictation/);
  await goToSentence(page, 2);
  const answer = page.getByRole("textbox").last();
  await shot("di0");
  await answer.fill("駅の前に喫茶店");
  await shot("di1");
  await button(page, /^Answer$/).click();
  await page.getByText(/Accuracy/).waitFor();
  // The answer box is dragged a little shorter, as a person can, so the sentence row and the result both fit.
  await answer.evaluate((box) => (box.style.height = `${box.getBoundingClientRect().height - 22}px`));
  await scrollPanel(
    page.getByText(/Accuracy/).locator("xpath=ancestor-or-self::*[contains(@class,'border')][1]"),
  );
  // The confirmation toast would cover the marked answer.
  await shot("di2", 7000);

  await pickExercise(page, /Fill/);
  await goToSentence(page, 3);
  const blanks = page.getByRole("textbox");
  await shot("cl0");
  await blanks.nth(0).fill("毎朝");
  await blanks.nth(1).fill("コーヒー");
  await blanks.nth(2).fill("飲む");
  await shot("cl1");
  await button(page, /^Answer$/).click();
  await page.getByText(/of 3 correct/).waitFor();
  await shot("cl2");
}

export async function pronunciationOn(page) {
  const toggle = page.getByRole("switch", { name: /Pronunciation/ });
  if (!(await toggle.isChecked())) await toggle.click();
  await page.waitForTimeout(2200);
}

/** Scrolls the panel holding `locator` until its end sits just above the panel's, as a person would. */
export async function scrollPanel(locator, gap = 12) {
  await locator.evaluate((element, space) => {
    let panel = element.parentElement;
    while (
      panel &&
      !(panel.scrollHeight > panel.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(panel).overflowY))
    )
      panel = panel.parentElement;
    if (panel)
      panel.scrollTop +=
        element.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + space;
  }, gap);
}
