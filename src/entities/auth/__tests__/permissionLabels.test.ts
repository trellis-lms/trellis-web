import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/routing";
import { PERMISSION_CATALOG } from "../account.constants";

type Labels = Record<string, { label?: string; description?: string }>;

const labelsOf = (locale: string): Labels =>
  (
    JSON.parse(readFileSync(join(process.cwd(), "src/i18n/messages", locale, "account.json"), "utf8")) as {
      permissions: Labels;
    }
  ).permissions;

describe("permission labels", () => {
  it.each(LOCALES)("%s names and explains every permission in product language", (locale) => {
    const labels = labelsOf(locale);

    const missing = Object.values(PERMISSION_CATALOG)
      .filter(({ key }) => !labels[key]?.label || !labels[key]?.description)
      .map(({ key }) => key);

    expect(missing).toEqual([]);
  });
});
