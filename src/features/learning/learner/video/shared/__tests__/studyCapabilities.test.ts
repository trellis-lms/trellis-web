import { afterEach, beforeEach, expect, it, vi } from "vitest";

/** What was read from the browser is kept in the module, so each test loads its own copy. */
const load = () => import("../studyCapabilities");

beforeEach(() => {
  vi.resetModules();
  // A browser that can do everything, so a capability lost on the way shows.
  vi.stubGlobal("window", {});
  vi.stubGlobal(
    "Translator",
    Object.assign(function Translator() {}, { availability: () => undefined }),
  );
  vi.stubGlobal("MediaRecorder", function MediaRecorder() {});
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => undefined } });
});

afterEach(() => vi.unstubAllGlobals());

it("moves only translation to the server", async () => {
  const { detectStudyCapabilities, translateOnServerInstead, TRANSLATION_SOURCES } = await load();
  const before = detectStudyCapabilities();
  expect(before.translation).toBe(TRANSLATION_SOURCES.ON_DEVICE);

  translateOnServerInstead();

  const after = detectStudyCapabilities();
  expect(after).toEqual({ ...before, translation: TRANSLATION_SOURCES.SERVER });
  expect(after.canRecordVoice).toBe(true);
  // A new object, or a subscribed component would not see the change.
  expect(after).not.toBe(before);
});

it("tells those still subscribed, after the change is readable", async () => {
  const { detectStudyCapabilities, subscribeToCapabilities, translateOnServerInstead } = await load();
  const seen: string[] = [];
  const gone = vi.fn();
  subscribeToCapabilities(() => seen.push(detectStudyCapabilities().translation));
  subscribeToCapabilities(gone)();

  translateOnServerInstead();

  expect(seen).toEqual(["server"]);
  expect(gone).not.toHaveBeenCalled();
});
