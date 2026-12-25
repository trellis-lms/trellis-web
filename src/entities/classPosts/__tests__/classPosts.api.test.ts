import { afterEach, expect, it, vi } from "vitest";
import { classPostsApi } from "../classPosts.api";
import { POST_PAGE_SIZE } from "../classPosts.constants";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch() {
  const fetch = vi
    .fn()
    .mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({}), { headers: { "Content-Type": "application/json" } })),
    );
  vi.stubGlobal("fetch", fetch);
  return () => {
    const [url, init] = fetch.mock.lastCall as [string, RequestInit];
    return { url: new URL(url, "https://app.example.test"), init, headers: new Headers(init.headers) };
  };
}

it("sends the version the teacher saw with every change to a post", async () => {
  const sent = stubFetch();
  const writes = [
    () => classPostsApi.edit("post-1", 4, { title: "Sample title", body: "Sample body" }),
    () => classPostsApi.publish("post-1", 4),
    () => classPostsApi.pin("post-1", 4),
    () => classPostsApi.unpin("post-1", 4),
    () => classPostsApi.remove("post-1", 4),
  ];

  for (const write of writes) {
    await write();
    expect(sent().headers.get("If-Match")).toBe('"4"');
    expect(sent().url.pathname).toContain("/api/class-posts/post-1");
  }
});

it("sends the attempt key when creating, so a retry does not post twice", async () => {
  const sent = stubFetch();

  await classPostsApi.create(
    { classIds: ["class-1"], title: "Sample title", body: "Sample body", publish: false },
    "attempt-1",
  );

  expect(sent().headers.get("Idempotency-Key")).toBe("attempt-1");
});

it.each([
  ["the teacher's", classPostsApi.ofClass, "/api/classes/class%201/posts"],
  ["the student's", classPostsApi.mineOfClass, "/api/me/classes/class%201/posts"],
])("reads %s list of a class one page at a time, from the cursor", async (_, list, path) => {
  const sent = stubFetch();

  await list("class 1", undefined);
  expect(sent().url.pathname).toBe(path);
  expect(sent().url.searchParams.get("first")).toBe(String(POST_PAGE_SIZE));
  expect(sent().url.searchParams.has("after")).toBe(false);

  await list("class 1", "cursor-2");
  expect(sent().url.searchParams.get("after")).toBe("cursor-2");
});
