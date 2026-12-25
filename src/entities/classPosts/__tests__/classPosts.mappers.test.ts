import { describe, expect, it } from "vitest";
import { POST_LIMITS, POST_STATES } from "../classPosts.constants";
import { toClassPost, toPostText, toReadPost, validatePostText } from "../classPosts.mappers";
import type { ClassPostDto, MyClassPostDto } from "../classPosts.types";

const draft: ClassPostDto = {
  id: "post-1",
  classId: "class-1",
  title: "Sample title",
  body: "Sample body",
  state: POST_STATES.DRAFT,
  createdAt: "2026-01-02T03:04:05Z",
  updatedAt: "2026-01-02T03:04:05Z",
};

const read: MyClassPostDto = {
  id: "post-1",
  classId: "class-1",
  className: "Sample class",
  authorName: "Sample Teacher",
  title: "Sample title",
  body: "Sample body",
  publishedAt: "2026-01-03T00:00:00Z",
};

describe("the teacher's view of a post", () => {
  it("reads a draft as unpinned, unpublished and unedited", () => {
    const post = toClassPost(draft);

    expect(post).toMatchObject({ state: POST_STATES.DRAFT, isPinned: false, version: 0 });
    expect(post.publishedAt).toBeUndefined();
    expect(post.editedAt).toBeUndefined();
  });

  it("keeps the pin, publication time, edit time and version of a published post", () => {
    const post = toClassPost({
      ...draft,
      state: POST_STATES.PUBLISHED,
      pinned: true,
      publishedAt: "2026-01-03T00:00:00Z",
      editedAt: "2026-01-04T00:00:00Z",
      version: 7,
    });

    expect(post).toMatchObject({
      state: POST_STATES.PUBLISHED,
      isPinned: true,
      publishedAt: "2026-01-03T00:00:00Z",
      editedAt: "2026-01-04T00:00:00Z",
      version: 7,
    });
  });

  it("does not take a server update time for an edit of the text", () => {
    expect(toClassPost({ ...draft, updatedAt: "2026-02-01T00:00:00Z" }).editedAt).toBeUndefined();
  });
});

describe("the student's view of a post", () => {
  it("keeps the class, the author and the pin and edit marks", () => {
    expect(toReadPost({ ...read, pinned: true, editedAt: "2026-01-04T00:00:00Z" })).toEqual({
      id: "post-1",
      classId: "class-1",
      className: "Sample class",
      authorName: "Sample Teacher",
      title: "Sample title",
      body: "Sample body",
      publishedAt: "2026-01-03T00:00:00Z",
      editedAt: "2026-01-04T00:00:00Z",
      isPinned: true,
    });
  });

  it("leaves the author empty when the server sends no name, and treats the post as unpinned", () => {
    const { authorName: _, ...anonymous } = read;
    const post = toReadPost(anonymous);

    expect(post.authorName).toBeUndefined();
    expect(post.isPinned).toBe(false);
  });
});

describe("what a teacher writes", () => {
  it("puts a title on one line and keeps the line breaks inside the body", () => {
    expect(toPostText({ title: "  Sample\r\n\ttitle  ", body: "\n first\n\nsecond \n" })).toEqual({
      title: "Sample title",
      body: "first\n\nsecond",
    });
  });

  it("requires a title and a body that are more than white space", () => {
    expect(validatePostText({ title: " \n\t", body: "  \n " })).toEqual({
      title: "required",
      body: "required",
    });
  });

  it("accepts text exactly at the limits, counting an emoji once and ignoring outer space", () => {
    const title = ` ${"😀".repeat(POST_LIMITS.TITLE)} `;

    expect(validatePostText({ title, body: "a".repeat(POST_LIMITS.BODY) })).toEqual({});
  });

  it("refuses one character over either limit", () => {
    expect(
      validatePostText({
        title: "a".repeat(POST_LIMITS.TITLE + 1),
        body: "a".repeat(POST_LIMITS.BODY + 1),
      }),
    ).toEqual({ title: "tooLong", body: "tooLong" });
  });
});
