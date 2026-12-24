import { describe, expect, it } from "vitest";
import { STATEMENT_SCORING } from "@/entities/learning/assessment/scoring.constants";
import { ROUND_MODES } from "../examRounds.constants";
import { emptyRoundForm, formOfSettings, modePreset, requestOfForm } from "../examRounds.form";
import type { RoundSettings } from "../examRounds.types";

const viewOfRequest = (form: ReturnType<typeof emptyRoundForm>) => requestOfForm(form) as RoundSettings;

describe("round form settings", () => {
  it.each(
    [true, false].flatMap((releaseAtHandIn) =>
      Object.values(STATEMENT_SCORING).map((statementScoring) => ({ releaseAtHandIn, statementScoring })),
    ),
  )("keeps %o through request and server view", (settings) => {
    const form = { ...emptyRoundForm("Sample round", ["class-1"]), ...settings };

    expect(requestOfForm(form)).toMatchObject(settings);
    expect(formOfSettings(viewOfRequest(form))).toMatchObject(settings);
  });

  it("reads a view without releaseAtHandIn as false", () => {
    const view = viewOfRequest(emptyRoundForm("Sample round", ["class-1"]));
    delete view.releaseAtHandIn;

    expect(formOfSettings(view).releaseAtHandIn).toBe(false);
  });

  it.each([
    [ROUND_MODES.PRACTICE, true],
    [ROUND_MODES.EXAM, false],
    [ROUND_MODES.HOMEWORK, false],
  ])("presets releaseAtHandIn for %s", (mode, expected) => {
    expect(modePreset(mode).releaseAtHandIn).toBe(expected);
  });
});
