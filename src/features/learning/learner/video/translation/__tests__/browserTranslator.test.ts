import { afterEach, expect, it, vi } from "vitest";
import { translatorAvailability } from "../browserTranslator";

const stubTranslator = (availability: () => Promise<string>) =>
  vi.stubGlobal(
    "Translator",
    Object.assign(function Translator() {}, { availability }),
  );

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("is unavailable in a browser without the API", async () => {
  await expect(translatorAvailability("en", "vi")).resolves.toBe("unavailable");
});

it("passes on what the browser answers for the pair", async () => {
  const availability = vi.fn(async () => "downloadable");
  stubTranslator(availability);

  await expect(translatorAvailability("en", "vi")).resolves.toBe("downloadable");
  expect(availability).toHaveBeenCalledWith({ sourceLanguage: "en", targetLanguage: "vi" });
});

it("gives up on a browser that never answers, but not at once", async () => {
  vi.useFakeTimers();
  stubTranslator(() => new Promise<string>(() => {}));
  const settled = vi.fn();
  void translatorAvailability("en", "vi").then(settled);

  await vi.advanceTimersByTimeAsync(2_999);
  expect(settled).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(settled).toHaveBeenCalledWith(undefined);
});
