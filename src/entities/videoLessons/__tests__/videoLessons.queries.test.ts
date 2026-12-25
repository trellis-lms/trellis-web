import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useMyVideoAssignment } from "../videoLessons.queries";

type Assignment = { open: boolean; opensAt: string };
type Options = { refetchInterval: (query: { state: { data: Assignment | undefined } }) => number | false };

// The hook only hands options to React Query, so returning them needs no renderer.
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: unknown) => options,
  useQueryClient: () => undefined,
}));

const NOW = Date.parse("2026-01-02T03:00:00Z");
const opensIn = (ms: number, open = false): Assignment => ({
  open,
  opensAt: new Date(NOW + ms).toISOString(),
});
const useIntervalFor = (data: Assignment | undefined) =>
  (useMyVideoAssignment("assignment-1") as unknown as Options).refetchInterval({ state: { data } });

beforeEach(() => vi.useFakeTimers({ now: NOW }));
afterEach(() => vi.useRealTimers());

it("does not poll an open lesson, or before the first answer", () => {
  expect(useIntervalFor(opensIn(-1_000, true))).toBe(false);
  expect(useIntervalFor(undefined)).toBe(false);
});

it.each([
  ["in ten minutes, once a minute", 600_000, 60_000],
  ["in twenty seconds, at that moment", 20_000, 20_000],
  ["by a moment already past on this clock, again soon but not at once", -5_000, 2_000],
])("asks for a lesson that opens %s", (_, untilOpen, interval) => {
  expect(useIntervalFor(opensIn(untilOpen))).toBe(interval);
});
