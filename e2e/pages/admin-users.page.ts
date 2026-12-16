import type { Locator } from "@playwright/test";
import { BasePage } from "./base.page";

/** The live user directory (`/admin-preview/users`) and the detail screen behind each row. */
export class AdminUsersPage extends BasePage {
  protected readonly path = "/admin-preview/users";

  get search(): Locator {
    return this.page.getByLabel("Find a user");
  }

  /** A directory row: the whole card is the link to the detail screen. */
  row(text: string): Locator {
    return this.page.getByRole("main").getByRole("link").filter({ hasText: text });
  }

  get dialog(): Locator {
    return this.page.getByRole("dialog");
  }

  /** The dialog's form: Astryx also announces the same text in a live region outside it. */
  get form(): Locator {
    return this.dialog.locator("form");
  }

  tab(name: string): Locator {
    return this.page.getByRole("tab", { name });
  }

  /** The page-level action, not the dialog's submit button of the same name. */
  action(name: string): Locator {
    return this.page.getByRole("main").getByRole("button", { name, exact: true });
  }

  async searchFor(text: string): Promise<void> {
    await this.search.fill(text);
  }

  /** Opens an action, gives the reason and confirms; the caller asserts what happened next. */
  async confirmWithReason(name: string, reason: string): Promise<void> {
    await this.dialog.getByLabel("Reason").fill(reason);
    await this.dialog.getByRole("button", { name, exact: true }).click();
  }
}
