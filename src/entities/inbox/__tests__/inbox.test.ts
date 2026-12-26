import { afterEach, expect, it, vi } from "vitest";
import { INBOX_KINDS } from "@/entities/instructor/inbox/inbox.constants";
import { isInboxMocked, MOCK_DOMAIN } from "@/mocks/domains";
import { inboxApi } from "../inbox.api";
import { INBOX_BACKEND_KINDS } from "../inbox.constants";
import { toInboxEntry, unreadLabel } from "../inbox.utils";
import type { InboxItemDto } from "../inbox.types";

const FALLBACK = "/notifications";
const item: InboxItemDto = {
  id: "7",
  kind: "HAND_IN",
  occurredAt: "2026-01-02T03:04:05Z",
  subject: "Sample Learner",
  targetType: "EXAM_ATTEMPT",
  targetId: "31",
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("maps backend kinds, and links one attempt to the paper to mark or to the result", () => {
  expect(toInboxEntry(item, FALLBACK)).toMatchObject({
    kind: INBOX_KINDS.HAND_IN,
    href: "/studio/assessment-sessions/papers/31",
    isUnread: true,
  });
  expect(toInboxEntry({ ...item, kind: "RESULT_RELEASED" }, FALLBACK).href).toBe("/learn/results/31");
});

it("shows a kind it does not know as a generic item instead of failing", () => {
  const unknown = { ...item, kind: "SOMETHING_NEW", readAt: item.occurredAt } as unknown as InboxItemDto;

  expect(toInboxEntry(unknown, FALLBACK)).toMatchObject({
    kind: INBOX_KINDS.OTHER,
    href: FALLBACK,
    isUnread: false,
  });
});

it("prints 99+ for anything above 99, also while the server still gives the exact count", () => {
  expect(unreadLabel({ count: 0, hasMore: false })).toBeNull();
  expect(unreadLabel({ count: 99, hasMore: false })).toBe("99");
  expect(unreadLabel({ count: 100, hasMore: false })).toBe("99+");
  expect(unreadLabel({ count: 100, hasMore: true })).toBe("99+");
});

it("marks everything read up to the loadedAt the server sent with the list, unchanged", async () => {
  // The browser runs an hour ahead, and the server's stamp is finer than a Date can hold.
  const loadedAt = "2026-01-02T07:00:00.123456Z";
  vi.useFakeTimers({ now: new Date("2026-01-02T08:00:00.000Z") });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ items: [item], hasNext: false, loadedAt }), {
        headers: { "Content-Type": "application/json" },
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);

  const page = await inboxApi.list({ first: 8 }, undefined);
  vi.setSystemTime(new Date("2026-01-02T08:30:00.000Z"));
  await inboxApi.markReadUntil(page.loadedAt);

  expect(fetch.mock.calls[1]?.[1]?.body).toBe(JSON.stringify({ at: loadedAt }));
});

it("keeps the inbox mocked while sign-in is mocked: the backend would refuse that session", () => {
  expect(isInboxMocked(new Set([MOCK_DOMAIN.AUTH]))).toBe(true);
  expect(isInboxMocked(new Set([MOCK_DOMAIN.INBOX]))).toBe(true);
  expect(isInboxMocked(new Set([MOCK_DOMAIN.CONFIG]))).toBe(false);
});

it("shows a class post as its own kind and opens that post", () => {
  const post: InboxItemDto = { ...item, kind: "CLASS_POST", targetType: "CLASS_POST", targetId: "a/1" };

  expect(toInboxEntry(post, FALLBACK)).toMatchObject({
    kind: INBOX_KINDS.CLASS_POST,
    href: "/learn/classes/posts/a%2F1",
  });
});

it("asks the server for exactly one kind when the list is filtered to class posts", () => {
  const matching = Object.entries(INBOX_BACKEND_KINDS).filter(([, kind]) => kind === INBOX_KINDS.CLASS_POST);

  expect(matching).toEqual([["CLASS_POST", INBOX_KINDS.CLASS_POST]]);
});

it("opens a moved due date on the lesson and a cancelled one on the to-do list", () => {
  const lesson: InboxItemDto = { ...item, targetType: "VIDEO_ASSIGNMENT", targetId: "9" };

  expect(toInboxEntry({ ...lesson, kind: "DUE_DATE_CHANGED" }, FALLBACK).href).toBe(
    "/learn/assignments/video/9",
  );
  expect(toInboxEntry({ ...lesson, kind: "ASSIGNMENT_CANCELLED" }, FALLBACK).href).toBe("/learn/assignments");
});
