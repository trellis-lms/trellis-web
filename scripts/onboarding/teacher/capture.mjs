/** Screenshots and the step list one film is made of. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const VIEWPORT = { width: 1440, height: 900 };
export const SCALE = 2;

/** Pages settle, toasts and the text cursor included, before a picture is taken. */
async function settle(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
}

export function createFilm(role, outDir) {
  const dir = join(outDir, role);
  mkdirSync(dir, { recursive: true });
  const steps = [];
  let count = 0;

  async function picture(page) {
    const file = `${String((count += 1)).padStart(3, "0")}.png`;
    await page.screenshot({ path: join(dir, file), animations: "disabled", caret: "hide" });
    return `${role}/${file}`;
  }

  async function locate(page, locator) {
    if (!locator) return null;
    await locator.waitFor();
    await locator.evaluate((element) => element.scrollIntoView({ block: "center", inline: "nearest" }));
    await settle(page);
    const box = await locator.boundingBox();
    if (!box) throw new Error("The control of a step has no box.");
    return box;
  }

  /** The open dialog, which the camera then keeps whole in the picture. */
  async function dialogBox(page) {
    const open = page.locator("dialog[open], [role=dialog], [role=alertdialog]").filter({ visible: true });
    return (await open.count()) ? open.last().boundingBox() : null;
  }

  return {
    /** A step that only shows something. */
    async show(page, id, locator) {
      await settle(page);
      const box = await locate(page, locator);
      steps.push({ id, box, dialog: await dialogBox(page), click: false, frames: [await picture(page)] });
    },
    /** A step that clicks one control. */
    async click(page, id, locator) {
      await settle(page);
      const box = await locate(page, locator);
      steps.push({ id, box, dialog: await dialogBox(page), click: true, frames: [await picture(page)] });
      await locator.click();
    },
    /** A step that types into one field, pictured after every few characters. */
    async type(page, id, locator, text, parts = 8) {
      await settle(page);
      const box = await locate(page, locator);
      const frames = [await picture(page)];
      await locator.click();
      const size = Math.ceil(text.length / parts);
      for (let end = size; end < text.length + size; end += size) {
        await locator.fill(text.slice(0, end));
        await page.waitForTimeout(120);
        frames.push(await picture(page));
      }
      steps.push({ id, box, dialog: await dialogBox(page), click: true, typing: true, frames });
    },
    save() {
      writeFileSync(
        join(outDir, `${role}.json`),
        JSON.stringify({ role, viewport: VIEWPORT, steps }, null, 1),
      );
      return steps.length;
    },
  };
}
