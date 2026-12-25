import { POST_LIMITS } from "./classPosts.constants";
import type { ClassPost, ClassPostDto, MyClassPostDto, PostText, ReadPost } from "./classPosts.types";

export const toClassPost = (dto: ClassPostDto): ClassPost => ({
  id: dto.id,
  title: dto.title,
  body: dto.body,
  state: dto.state,
  isPinned: dto.pinned ?? false,
  createdAt: dto.createdAt,
  publishedAt: dto.publishedAt,
  editedAt: dto.editedAt,
  version: dto.version ?? 0,
});

export const toReadPost = (dto: MyClassPostDto): ReadPost => ({
  id: dto.id,
  title: dto.title,
  body: dto.body,
  isPinned: dto.pinned ?? false,
  publishedAt: dto.publishedAt,
  editedAt: dto.editedAt,
  authorName: dto.authorName,
  classId: dto.classId,
  className: dto.className,
});

/** A title is one line, so a pasted line break or tab becomes a space. */
export const toPostText = ({ title, body }: PostText): PostText => ({
  title: title.replace(/\s+/g, " ").trim(),
  body: body.trim(),
});

export type PostTextError = "required" | "tooLong";
export type PostTextErrors = { title?: PostTextError; body?: PostTextError };

/** Characters as the user sees them: an emoji counts once, like the backend's code points. */
function errorOf(value: string, limit: number): PostTextError | undefined {
  if (!value) return "required";
  return Array.from(value).length > limit ? "tooLong" : undefined;
}

/** The same rules as the backend, so a field error shows before anything is sent. */
export function validatePostText(text: PostText): PostTextErrors {
  const { title, body } = toPostText(text);
  const titleError = errorOf(title, POST_LIMITS.TITLE),
    bodyError = errorOf(body, POST_LIMITS.BODY);
  return { ...(titleError ? { title: titleError } : {}), ...(bodyError ? { body: bodyError } : {}) };
}
