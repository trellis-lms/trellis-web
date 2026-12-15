import type { Locator } from "@playwright/test";
import { BasePage } from "./base.page";

export class AccountPage extends BasePage {
  protected readonly path = "/account";

  email(address: string): Locator {
    return this.page.getByText(address, { exact: true });
  }

  get signOut(): Locator {
    return this.page.getByRole("button", { name: "Sign out", exact: true });
  }
}
