import { expect, it, vi } from "vitest";
import { classPostsKeys, useClassPosts, useMyClassPosts } from "../classPosts.queries";

type Page = { hasNext?: boolean; nextCursor?: string };
type Options = { getNextPageParam: (page: Page) => string | undefined };

// The hooks only hand options to React Query, so returning them needs no renderer.
vi.mock("@tanstack/react-query", () => ({
  useInfiniteQuery: (options: unknown) => options,
  useQuery: (options: unknown) => options,
  useQueryClient: () => undefined,
}));

it.each([
  ["the teacher's", useClassPosts],
  ["the student's", useMyClassPosts],
])("asks for another page of %s list only while the server says there is one", (_, useList) => {
  const { getNextPageParam } = useList("class-1") as unknown as Options;

  expect(getNextPageParam({ hasNext: true, nextCursor: "cursor-2" })).toBe("cursor-2");
  expect(getNextPageParam({ hasNext: false, nextCursor: "cursor-2" })).toBeUndefined();
  expect(getNextPageParam({})).toBeUndefined();
});

it("keeps every list and post under one key, so one write refreshes them all", () => {
  const keys = [
    classPostsKeys.ofClass("class-1"),
    classPostsKeys.mineOfClass("class-1"),
    classPostsKeys.mine("post-1"),
  ];

  for (const key of keys) expect(key.slice(0, classPostsKeys.all.length)).toEqual(classPostsKeys.all);
  expect(new Set(keys.map((key) => JSON.stringify(key))).size).toBe(keys.length);
});
