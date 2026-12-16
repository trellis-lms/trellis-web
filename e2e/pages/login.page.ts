import type { Locator } from "@playwright/test";
import type { TestUser } from "../data/users";
import { BasePage } from "./base.page";

export class LoginPage extends BasePage {
  protected readonly path = "/login";

  get submit(): Locator {
    return this.page.getByRole("button", { name: "Sign in", exact: true });
  }

  get invalidCredentials(): Locator {
    return this.page.getByText("Email or password is incorrect.");
  }

  async fill(user: TestUser): Promise<void> {
    await this.page.getByLabel(/^Email/).fill(user.email);
    await this.page.getByLabel(/^Password/).fill(user.password);
  }

  async signIn(user: TestUser): Promise<void> {
    await this.fill(user);
    await this.submit.click();
  }
}
