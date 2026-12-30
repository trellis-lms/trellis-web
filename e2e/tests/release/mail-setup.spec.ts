import type { Page } from "@playwright/test";
import { ADMIN_ROUTES } from "../../../src/shared/constants/routes/admin.routes";
import { ADMINISTRATOR } from "../../data/navigation";
import { MAIL_CATCHER } from "../../data/release";
import { REAL_BACKEND } from "../../data/real-backend";
import { expect, test } from "../../fixtures/base-test";
import { LoginPage } from "../../pages/login.page";
import { watchErrors } from "../../utils/hostile";
import { runMark, shot, signInByScreen } from "../../utils/release";

/**
 * A server with a new mail setting can bring somebody in: the administrator names the mail server, tries it,
 * saves it, and a new sign-up gets its message there and finishes with it. The server is a catcher (Mailpit)
 * the run is given, so nothing leaves the machine. The setting stays saved after the run.
 */
test.skip(!REAL_BACKEND, "Needs a real backend.");
test.skip(!MAIL_CATCHER.host || !MAIL_CATCHER.api, "No mail catcher in the environment.");

const MAIL_WAIT_MS = 60_000;
type Found = { messages: { ID: string; Subject: string }[] };

/** The text of the newest message to an address, once there is one. */
async function mailTo(page: Page, address: string): Promise<{ subject: string; text: string }> {
  let found: Found["messages"] = [];
  await expect
    .poll(
      async () => {
        const url = `${MAIL_CATCHER.api}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`;
        found = ((await (await page.request.get(url)).json()) as Found).messages;
        return found.length;
      },
      { message: `mail to ${address}`, timeout: MAIL_WAIT_MS },
    )
    .toBeGreaterThan(0);
  const newest = found[0] as Found["messages"][number];
  const message = await page.request.get(`${MAIL_CATCHER.api}/api/v1/message/${newest.ID}`);
  return { subject: newest.Subject, text: ((await message.json()) as { Text: string }).Text };
}

test("an administrator sets the mail server and a new sign-up receives its mail", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(!ADMINISTRATOR.password, "No administrator account in the environment.");
  test.setTimeout(5 * 60_000);
  const mark = runMark();
  const sender = `trellis-${mark}@example.test`;
  const errors: string[] = [];

  await signInByScreen(page, ADMINISTRATOR);
  watchErrors(page, errors, () => "mail settings");
  await page.goto(`/en${ADMIN_ROUTES.email}`);
  const choose = async (label: string, option: string) => {
    await page.getByRole("combobox", { name: label }).click();
    await page.getByRole("option", { name: option, exact: true }).click();
  };
  await page.getByLabel(/^Server/).fill(MAIL_CATCHER.host);
  await choose("Port", MAIL_CATCHER.port);
  await choose("Security", "STARTTLS");
  await page.getByLabel(/^Sender name/).fill("Trellis acceptance");
  await page.getByLabel(/^Sender address/).fill(sender);
  await shot(page, test.info(), "mail-settings-filled");

  // The test message goes to the administrator, before anything is saved.
  await page.getByRole("button", { name: "Send a test email" }).click();
  await expect(page.getByText(`Test message sent to ${ADMINISTRATOR.email}.`).first()).toBeVisible({
    timeout: MAIL_WAIT_MS,
  });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Email settings saved").first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/^Server/)).toHaveValue(MAIL_CATCHER.host);
  await expect(page.getByLabel(/^Sender address/)).toHaveValue(sender);
  await shot(page, test.info(), "mail-settings-saved");

  const email = `signup-${mark}@example.test`;
  const password = `Signup-${mark}-${crypto.randomUUID().slice(0, 8)}`;
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  watchErrors(visitor, errors, () => "sign-up");
  await visitor.goto("/en/register");
  await visitor.getByLabel(/^Display name/).fill(`Signup ${mark}`);
  await visitor.getByLabel(/^Email/).fill(email);
  await visitor.getByLabel(/^Password/).fill(password);
  await visitor.getByRole("button", { name: "Register", exact: true }).click();
  await expect(visitor.getByText("Check your email").first()).toBeVisible();

  const mail = await mailTo(visitor, email);
  // The link names the public address of the server's web app; this run's web app is where it is opened.
  const found = /https?:\/\/\S*verify-email\S*/.exec(mail.text);
  expect(found, "a link to confirm the address").not.toBeNull();
  const link = new URL(String(found?.[0]));
  await visitor.goto(`${link.pathname}${link.search}${link.hash}`);
  await visitor.getByRole("button", { name: "Verify email" }).click();
  await expect(visitor.getByText("Email verified").first()).toBeVisible();
  const login = new LoginPage(visitor);
  await login.goto();
  await login.signIn({ email, password });
  await expect(visitor).not.toHaveURL(/\/login/);
  await shot(visitor, test.info(), "mail-signup-signed-in");
  await visitor.context().close();
  expect(errors, "console errors").toEqual([]);
});
