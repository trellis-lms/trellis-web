import { POST_LIMITS, POST_STATES } from "@/entities/classPosts/classPosts.constants";
import { toPostText, validatePostText } from "@/entities/classPosts/classPosts.mappers";
import type { ClassPost, PostText, ReadPost } from "@/entities/classPosts/classPosts.types";
import {
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_NOW,
  INSTRUCTOR_OUTCOMES as O,
  INSTRUCTOR_PERSONAS as P,
} from "../model/instructor.constants";
import type { InstructorActor, InstructorModel, InstructorResult } from "../model/instructor.types";
import { CLASS_POST_ACTIONS as A, CLASS_POST_ERRORS } from "./classPosts.constants";

/** A post of the sample store: the screens' post, and what only the store needs. */
export type SampleClassPost = Omit<ClassPost, "isPinned"> & { classId: string; pinnedAt?: string };

export type ClassPostCommand =
  | ({ kind: typeof A.CREATE; classIds: readonly string[]; publish: boolean } & PostText)
  | ({ postId: string; expectedVersion: number } & (
      | ({ kind: typeof A.EDIT } & PostText)
      | { kind: typeof A.PUBLISH }
      | { kind: typeof A.PIN; isPinned: boolean }
      | { kind: typeof A.DELETE }
    ));

/** The teacher's writes on the posts of their classes, under the backend's rules. */
export function applyClassPostCommand(
  model: InstructorModel,
  command: ClassPostCommand,
  actor: InstructorActor,
): InstructorResult {
  if (actor.persona !== P.PERSONAL || !actor.userId) return { ok: false, error: E.FORBIDDEN };
  if (actor.outcome !== O.SUCCESS)
    return { ok: false, error: actor.outcome === O.CONFLICT ? E.CONFLICT : E.FAILURE };
  const now = actor.now ?? INSTRUCTOR_NOW;
  const canWrite = (classId: string) =>
    model.teachingCohorts.some(
      (item) => item.id === classId && item.instructorId === actor.userId && !item.personal.archived,
    );
  if ("title" in command && Object.keys(validatePostText(command)).length)
    return { ok: false, error: E.REQUIRED };

  if (command.kind === A.CREATE) {
    if (!command.classIds.length) return { ok: false, error: E.REQUIRED };
    if (!command.classIds.every(canWrite)) return { ok: false, error: E.FORBIDDEN };
    const created = command.classIds.map<SampleClassPost>((classId, index) => ({
      ...toPostText(command),
      id: `class-post-${model.classPostSequence + index}`,
      classId,
      state: command.publish ? POST_STATES.PUBLISHED : POST_STATES.DRAFT,
      createdAt: now,
      ...(command.publish ? { publishedAt: now } : {}),
      version: 1,
    }));
    return {
      ok: true,
      model: {
        ...model,
        classPostSequence: model.classPostSequence + created.length,
        classPosts: [...model.classPosts, ...created],
      },
    };
  }

  const post = model.classPosts.find((item) => item.id === command.postId);
  if (!post) return { ok: false, error: E.NOT_FOUND };
  if (!canWrite(post.classId)) return { ok: false, error: E.FORBIDDEN };
  if (post.version !== command.expectedVersion) return { ok: false, error: E.CONFLICT };
  if (command.kind === A.DELETE)
    return {
      ok: true,
      model: { ...model, classPosts: model.classPosts.filter((item) => item !== post) },
    };

  const isPublished = post.state === POST_STATES.PUBLISHED;
  if (isPublished === (command.kind === A.PUBLISH) && command.kind !== A.EDIT)
    return { ok: false, error: E.CONFLICT };
  let next: SampleClassPost = post;
  if (command.kind === A.EDIT) {
    const text = toPostText(command);
    if (text.title === post.title && text.body === post.body) return { ok: true, model };
    next = { ...post, ...text, ...(isPublished ? { editedAt: now } : {}) };
  } else if (command.kind === A.PUBLISH) {
    next = { ...post, state: POST_STATES.PUBLISHED, publishedAt: now };
  } else {
    if (Boolean(post.pinnedAt) === command.isPinned) return { ok: true, model };
    const pinned = model.classPosts.filter((item) => item.classId === post.classId && item.pinnedAt);
    if (command.isPinned && pinned.length >= POST_LIMITS.PINNED)
      return { ok: false, error: CLASS_POST_ERRORS.PIN_LIMIT };
    const { pinnedAt: _, ...unpinned } = post;
    next = command.isPinned ? { ...post, pinnedAt: now } : unpinned;
  }
  const saved = { ...next, version: post.version + 1 };
  return {
    ok: true,
    model: { ...model, classPosts: model.classPosts.map((item) => (item === post ? saved : item)) },
  };
}

const newest = (post: SampleClassPost) => post.publishedAt ?? post.createdAt;

/** Pinned posts first, the latest pin on top, then the newest. */
export function postsOfClass(model: InstructorModel, classId: string): ClassPost[] {
  return model.classPosts
    .filter((post) => post.classId === classId)
    .toSorted(
      (a, b) =>
        (b.pinnedAt ?? "").localeCompare(a.pinnedAt ?? "") ||
        newest(b).localeCompare(newest(a)) ||
        b.id.localeCompare(a.id),
    )
    .map(({ classId: _, pinnedAt, ...post }) => ({ ...post, isPinned: Boolean(pinnedAt) }));
}

/** The published posts of the classes a student is in, class by class in the teacher's order. */
export function postsForStudent(model: InstructorModel, studentId: string): ReadPost[] {
  return model.teachingCohorts
    .filter((group) => group.members.some((member) => member.id === studentId))
    .flatMap((group) =>
      postsOfClass(model, group.id).flatMap(({ publishedAt, editedAt, id, title, body, isPinned }) =>
        publishedAt
          ? [
              {
                id,
                title,
                body,
                isPinned,
                publishedAt,
                editedAt,
                authorName: group.instructorName,
                classId: group.id,
                className: group.name,
              },
            ]
          : [],
      ),
    );
}
