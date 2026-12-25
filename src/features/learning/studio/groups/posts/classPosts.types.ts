import type { ClassPost, PostText } from "@/entities/classPosts/classPosts.types";

/** What a write came to. The saved post carries the version the next write has to name. */
export type PostOutcome = { ok: true; post?: ClassPost | undefined } | { ok: false; reason: string };

/** The writes the screens ask for; the sample store and the server each bring their own. */
export type PostActions = {
  create: (text: PostText, classIds: readonly string[], publish: boolean) => Promise<PostOutcome>;
  edit: (post: ClassPost, text: PostText) => Promise<PostOutcome>;
  publish: (post: ClassPost) => Promise<PostOutcome>;
  setPinned: (post: ClassPost, isPinned: boolean) => Promise<PostOutcome>;
  remove: (post: ClassPost) => Promise<PostOutcome>;
};

export type PickableClass = { id: string; name: string; students: number };
