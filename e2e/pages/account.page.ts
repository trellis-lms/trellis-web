import type { Locator } from "@playwright/test";
import { BasePage } from "./base.page";

export class AccountPage extends BasePage {
  protected readonly path = "/account";

  email(address: string): Locator {
    // The shell's account menu repeats the address, so look only at the page itself.
    return this.page.getByRole("main").getByText(address, { exact: true });
  }

  async signOut(): Promise<void> {
    await this.page.getByRole("button", { name: "Open account menu", exact: true }).click();
    await this.page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  }
}
