import { afterEach, expect, it, vi } from "vitest";
import { readPending, writePending } from "../pendingStore";

const KEY = "sample.pending";

function stubStorage() {
  const items = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    },
  });
  return items;
}

afterEach(() => vi.unstubAllGlobals());

it("keeps work until the list is empty, then leaves nothing behind", () => {
  const items = stubStorage();
  writePending(KEY, [{ id: "1" }]);
  expect(readPending(KEY)).toEqual([{ id: "1" }]);
  writePending(KEY, []);
  expect(items.has(KEY)).toBe(false);
});

it("reads a damaged entry as no work", () => {
  const items = stubStorage();
  items.set(KEY, "{broken");
  expect(readPending(KEY)).toEqual([]);
  items.set(KEY, '{"id":"1"}');
  expect(readPending(KEY)).toEqual([]);
});

it("does not throw when the browser refuses storage", () => {
  const refuse = () => {
    throw new Error("denied");
  };
  vi.stubGlobal("window", { localStorage: { getItem: refuse, setItem: refuse, removeItem: refuse } });
  expect(() => writePending(KEY, [{ id: "1" }])).not.toThrow();
  expect(readPending(KEY)).toEqual([]);
});
