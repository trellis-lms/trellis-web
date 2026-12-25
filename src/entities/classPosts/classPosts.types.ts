import type { components } from "@/shared/api/generated/openapi";
import type { PostState } from "./classPosts.constants";

type Schemas = components["schemas"];

export type ClassPostDto = Schemas["ClassPostView"];
export type ClassPostPageDto = Schemas["ClassPostPage"];
export type CreateClassPostsBody = Schemas["ClassPostsRequest"];
export type EditClassPostBody = Schemas["ClassPostRequest"];
export type MyClassPostDto = Schemas["MyClassPostView"];
export type MyClassPostPageDto = Schemas["MyClassPostPage"];

/** What a teacher writes. */
export type PostText = { title: string; body: string };

/** A post as its teacher's screens read it, whether it comes from the server or the sample store. */
export type ClassPost = PostText & {
  id: string;
  state: PostState;
  isPinned: boolean;
  createdAt: string;
  publishedAt?: string | undefined;
  editedAt?: string | undefined;
  version: number;
};

/** A published post as the students of its class read it. */
export type ReadPost = PostText & {
  id: string;
  isPinned: boolean;
  publishedAt: string;
  editedAt?: string | undefined;
  authorName?: string | undefined;
  classId: string;
  className: string;
};
