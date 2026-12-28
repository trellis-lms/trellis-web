import { LEARNERS, RELEASE_CONFIGURED } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { runMark, shot, signInByScreen } from "../../utils/release";

/**
 * What a change to a student's own item set does to what they have learned of it: order and
 * explanation are cosmetic, a changed answer sends that one question back to "not practised".
 */
test.skip(!REAL_BACKEND || !RELEASE_CONFIGURED, "Needs a real backend and the accounts in the environment.");

test("a cosmetic edit keeps what was learned and a changed answer resets it", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const mark = runMark();
  const question = (number: number, prompt: string, correct: "A" | "B", explanation = "") =>
    [
      `Question ${number}. ${prompt} ${mark}?`,
      `${correct === "A" ? "*" : ""}A. left`,
      `${correct === "B" ? "*" : ""}B. right`,
      explanation && `Explanation: ${explanation}`,
    ]
      .filter(Boolean)
      .join("\n");
  const examText = page.getByRole("textbox", { name: "Exam text" });
  const save = page.getByRole("button", { name: "Save set" });
  const view = (name: string) => page.getByRole("radio", { name });
  const tile = (prompt: string, state: string) =>
    page.getByRole("button", { name: new RegExp(`${state}: ${prompt} ${mark}`) });

  async function saveText(...questions: string[]) {
    await view("Edit").click();
    await examText.fill(questions.join("\n\n"));
    await save.click();
    await expect(save).toBeDisabled();
    // Read the progress from the server again, not from what the page still holds.
    await page.reload();
    await view("Games").click();
  }

  const [learner] = LEARNERS;
  if (!learner) throw new Error("No student account is configured.");
  await signInByScreen(page, learner);
  await page.goto("/en/learn/practice/new");
  await page.getByRole("textbox", { name: "Exam title" }).fill(`Release practice ${mark}`);
  await examText.fill(
    [question(1, "Alpha", "A"), question(2, "Bravo", "B"), question(3, "Charlie", "A")].join("\n\n"),
  );
  await save.click();
  await expect(page).toHaveURL(/\/learn\/practice\/\d+$/);

  await view("Flashcards").click();
  for (const card of [1, 2, 3]) {
    await expect(page.getByText(`Card ${card} of 3`)).toBeVisible();
    // Turning the card puts the focus on it, which is where the "got it" key listens.
    await page
      .getByRole("button", { name: /^Question/ })
      .or(page.getByRole("button", { name: "Show the answer" }))
      .first()
      .click();
    await page.keyboard.press("2");
  }
  await view("Games").click();
  await expect(page.getByText("Know 3/3")).toBeVisible();
  await shot(page, testInfo, "30-practice-all-known");

  await saveText(
    question(1, "Charlie", "A"),
    question(2, "Alpha", "A", "An explanation added later"),
    question(3, "Bravo", "B"),
  );
  await expect(page.getByText("Know 3/3")).toBeVisible();
  await shot(page, testInfo, "31-practice-after-cosmetic-edit");

  await saveText(question(1, "Charlie", "A"), question(2, "Alpha", "A"), question(3, "Bravo", "A"));
  await expect(page.getByText("Know 2/3")).toBeVisible();
  await expect(tile("Bravo", "not practised")).toBeVisible();
  await expect(tile("Alpha", "already known")).toBeVisible();
  await expect(tile("Charlie", "already known")).toBeVisible();
  await shot(page, testInfo, "32-practice-after-answer-change");
});
