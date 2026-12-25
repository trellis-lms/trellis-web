import { describe, expect, it } from "vitest";
import { POST_LIMITS, POST_STATES } from "@/entities/classPosts/classPosts.constants";
import type { TeachingCohort } from "../../groups/teachingGroups.types";
import {
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../../model/instructor.constants";
import { createBlankInstructorModel } from "../../model/instructor.fixtures";
import type { InstructorActor, InstructorModel } from "../../model/instructor.types";
import { CLASS_POST_ACTIONS as A, CLASS_POST_ERRORS } from "../classPosts.constants";
import {
  applyClassPostCommand,
  postsForStudent,
  postsOfClass,
  type ClassPostCommand,
} from "../classPosts.preview";

const TEACHER = "teacher-1";
const STUDENT = "student-1";
const TEXT = { title: "Sample title", body: "Sample body" };
const at = (day: number) => `2026-01-${String(day).padStart(2, "0")}T00:00:00Z`;

const cohort = (id: string, archived = false): TeachingCohort => ({
  id,
  name: `Sample ${id}`,
  scope: INSTRUCTOR_SCOPES.PERSONAL,
  instructorId: TEACHER,
  instructorName: "Sample Teacher",
  revision: 1,
  members: [{ id: STUDENT, name: "Sample Learner" }],
  personal: { description: "", archived, formerMembers: [], invitations: [] },
});

const store = (): InstructorModel => ({
  ...createBlankInstructorModel(""),
  teachingCohorts: [cohort("class-1"), cohort("class-2"), cohort("class-old", true)],
});

const actor = (now = at(1)): InstructorActor => ({
  persona: INSTRUCTOR_PERSONAS.PERSONAL,
  outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
  userId: TEACHER,
  now,
});

function apply(model: InstructorModel, command: ClassPostCommand, now?: string): InstructorModel {
  const result = applyClassPostCommand(model, command, actor(now));
  if (!result.ok) throw new Error(`Refused: ${result.error}`);
  return result.model;
}

const create = (
  model: InstructorModel,
  options: { classIds?: string[]; publish?: boolean; title?: string; now?: string } = {},
) =>
  apply(
    model,
    {
      kind: A.CREATE,
      classIds: options.classIds ?? ["class-1"],
      publish: options.publish ?? true,
      title: options.title ?? TEXT.title,
      body: TEXT.body,
    },
    options.now,
  );

const post = (model: InstructorModel, title: string = TEXT.title, classId = "class-1") => {
  const found = postsOfClass(model, classId).find((item) => item.title === title);
  if (!found) throw new Error(`No post titled ${title}`);
  return found;
};

const target = (model: InstructorModel, title?: string) => {
  const { id, version } = post(model, title);
  return { postId: id, expectedVersion: version };
};

const pin = (model: InstructorModel, title: string, now?: string, isPinned = true) =>
  apply(model, { kind: A.PIN, isPinned, ...target(model, title) }, now);

const titles = (model: InstructorModel) => postsOfClass(model, "class-1").map((item) => item.title);

describe("creating a post", () => {
  it("gives each chosen class its own post with its own id", () => {
    const model = create(store(), { classIds: ["class-1", "class-2"] });
    const first = post(model);
    const second = post(model, TEXT.title, "class-2");

    expect(model.classPosts).toHaveLength(2);
    expect(first.id).not.toBe(second.id);
    const ids = create(model, { classIds: ["class-1", "class-2"] }).classPosts.map((item) => item.id);
    expect(new Set(ids).size).toBe(4);

    const removed = apply(model, { kind: A.DELETE, ...target(model) });
    expect(postsOfClass(removed, "class-2")).toHaveLength(1);
  });

  it("shows students a published post but not a draft", () => {
    const published = create(store(), { title: "Published", now: at(2) });
    const model = create(published, { title: "Draft", publish: false });

    expect(post(model, "Published")).toMatchObject({ state: POST_STATES.PUBLISHED, publishedAt: at(2) });
    expect(post(model, "Draft").state).toBe(POST_STATES.DRAFT);
    expect(post(model, "Draft").publishedAt).toBeUndefined();
    expect(postsForStudent(model, STUDENT).map((item) => item.title)).toEqual(["Published"]);
    expect(postsForStudent(model, "stranger")).toEqual([]);
  });

  it("stores the title on one line and trims the body", () => {
    const model = apply(store(), {
      kind: A.CREATE,
      classIds: ["class-1"],
      publish: true,
      title: " Sample\ntitle ",
      body: " Sample body\n",
    });

    expect(post(model)).toMatchObject(TEXT);
  });

  it.each([
    ["a blank title", { ...TEXT, title: " \n " }],
    ["a blank body", { ...TEXT, body: " \n " }],
    ["a title over the limit", { ...TEXT, title: "a".repeat(POST_LIMITS.TITLE + 1) }],
    ["a body over the limit", { ...TEXT, body: "a".repeat(POST_LIMITS.BODY + 1) }],
  ])("refuses %s, on creating and on editing", (_, text) => {
    const model = create(store());
    const refused = { ok: false, error: INSTRUCTOR_ERRORS.REQUIRED };

    expect(
      applyClassPostCommand(
        model,
        { kind: A.CREATE, classIds: ["class-1"], publish: true, ...text },
        actor(),
      ),
    ).toEqual(refused);
    expect(applyClassPostCommand(model, { kind: A.EDIT, ...target(model), ...text }, actor())).toEqual(
      refused,
    );
  });

  it("refuses a post for no class", () => {
    expect(
      applyClassPostCommand(store(), { kind: A.CREATE, classIds: [], publish: true, ...TEXT }, actor()),
    ).toEqual({ ok: false, error: INSTRUCTOR_ERRORS.REQUIRED });
  });

  it.each([
    ["an archived class", "class-old"],
    ["an unknown class", "class-none"],
  ])("refuses the whole request when one of the classes is %s", (_, classId) => {
    expect(
      applyClassPostCommand(
        store(),
        { kind: A.CREATE, classIds: ["class-1", classId], publish: true, ...TEXT },
        actor(),
      ),
    ).toEqual({ ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN });
  });

  it("refuses another teacher and a visitor", () => {
    const command: ClassPostCommand = { kind: A.CREATE, classIds: ["class-1"], publish: true, ...TEXT };
    const refused = { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };

    expect(applyClassPostCommand(store(), command, { ...actor(), userId: "teacher-2" })).toEqual(refused);
    expect(
      applyClassPostCommand(store(), command, { ...actor(), persona: INSTRUCTOR_PERSONAS.NONE }),
    ).toEqual(refused);
  });
});

describe("changing a post", () => {
  it("marks a published post edited only when its text changed", () => {
    const model = create(store());
    const same = apply(
      model,
      { kind: A.EDIT, ...target(model), title: ` ${TEXT.title} `, body: `${TEXT.body}\n` },
      at(3),
    );
    const changed = apply(same, { kind: A.EDIT, ...target(same), ...TEXT, body: "New body" }, at(4));

    expect(post(same).editedAt).toBeUndefined();
    expect(post(same).version).toBe(post(model).version);
    expect(post(changed)).toMatchObject({ body: "New body", editedAt: at(4), publishedAt: at(1) });
    expect(post(changed).version).toBe(post(model).version + 1);
  });

  it("does not mark an edited draft", () => {
    const model = create(store(), { publish: false });
    const changed = apply(model, { kind: A.EDIT, ...target(model), ...TEXT, body: "New body" }, at(3));

    expect(post(changed).body).toBe("New body");
    expect(post(changed).editedAt).toBeUndefined();
  });

  it("publishes a draft at the time of publishing, once", () => {
    const draft = create(store(), { publish: false });
    const model = apply(draft, { kind: A.PUBLISH, ...target(draft) }, at(5));

    expect(post(model)).toMatchObject({ state: POST_STATES.PUBLISHED, publishedAt: at(5) });
    expect(post(model).editedAt).toBeUndefined();
    expect(postsForStudent(model, STUDENT)).toHaveLength(1);
    expect(applyClassPostCommand(model, { kind: A.PUBLISH, ...target(model) }, actor())).toEqual({
      ok: false,
      error: INSTRUCTOR_ERRORS.CONFLICT,
    });
  });

  it("removes only the chosen post", () => {
    const model = create(create(store(), { title: "Keep" }), { title: "Remove" });
    const removed = apply(model, { kind: A.DELETE, ...target(model, "Remove") });

    expect(titles(removed)).toEqual(["Keep"]);
  });

  it("refuses a change made from an old version or to a post that is gone", () => {
    const model = create(store());
    const stale = { ...target(model), expectedVersion: 0 };

    expect(applyClassPostCommand(model, { kind: A.DELETE, ...stale }, actor())).toEqual({
      ok: false,
      error: INSTRUCTOR_ERRORS.CONFLICT,
    });
    expect(
      applyClassPostCommand(model, { kind: A.DELETE, postId: "gone", expectedVersion: 1 }, actor()),
    ).toEqual({ ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND });
  });

  it("refuses every change once the class is archived", () => {
    const model = create(store(), { publish: false });
    const archived = {
      ...model,
      teachingCohorts: [cohort("class-1", true)],
    };
    const commands: ClassPostCommand[] = [
      { kind: A.EDIT, ...target(model), ...TEXT, body: "New body" },
      { kind: A.PUBLISH, ...target(model) },
      { kind: A.PIN, isPinned: true, ...target(model) },
      { kind: A.DELETE, ...target(model) },
    ];

    for (const command of commands)
      expect(applyClassPostCommand(archived, command, actor())).toEqual({
        ok: false,
        error: INSTRUCTOR_ERRORS.FORBIDDEN,
      });
  });
});

describe("pinning", () => {
  const full = () => {
    let model = store();
    for (const title of ["One", "Two", "Three", "Four"]) model = create(model, { title });
    for (const title of ["One", "Two", "Three"]) model = pin(model, title);
    return model;
  };

  it(`refuses one more than ${POST_LIMITS.PINNED} pinned posts in a class`, () => {
    const model = full();

    expect(
      applyClassPostCommand(model, { kind: A.PIN, isPinned: true, ...target(model, "Four") }, actor()),
    ).toEqual({ ok: false, error: CLASS_POST_ERRORS.PIN_LIMIT });
  });

  it("counts the limit for each class on its own", () => {
    const model = create(full(), { classIds: ["class-2"], title: "Other" });
    const { id, version } = post(model, "Other", "class-2");
    const pinned = apply(model, { kind: A.PIN, isPinned: true, postId: id, expectedVersion: version });

    expect(post(pinned, "Other", "class-2").isPinned).toBe(true);
  });

  it("frees a place when a post is unpinned", () => {
    const unpinned = pin(full(), "One", at(2), false);
    const model = pin(unpinned, "Four");

    expect(post(unpinned, "One").isPinned).toBe(false);
    expect(post(model, "Four").isPinned).toBe(true);
  });

  it("changes nothing when an already pinned post is pinned again", () => {
    const model = full();

    expect(pin(model, "One", at(9))).toBe(model);
  });

  it("refuses to pin a draft", () => {
    const model = create(store(), { publish: false });

    expect(applyClassPostCommand(model, { kind: A.PIN, isPinned: true, ...target(model) }, actor())).toEqual({
      ok: false,
      error: INSTRUCTOR_ERRORS.CONFLICT,
    });
  });
});

describe("the order of a class's posts", () => {
  const three = () => {
    let model = store();
    for (const [index, title] of ["Old", "Middle", "New"].entries())
      model = create(model, { title, now: at(index + 1) });
    return model;
  };

  it("puts the newest post first", () => {
    expect(titles(three())).toEqual(["New", "Middle", "Old"]);
  });

  it("puts pinned posts first with the latest pin on top, and restores the order on unpin", () => {
    const model = pin(pin(three(), "Middle", at(10)), "Old", at(11));

    expect(titles(model)).toEqual(["Old", "Middle", "New"]);
    expect(titles(pin(model, "Old", at(12), false))).toEqual(["Middle", "New", "Old"]);
    expect(postsForStudent(model, STUDENT).map((item) => item.title)).toEqual(["Old", "Middle", "New"]);
  });

  it("places a draft by when it was written and a published draft by when it was published", () => {
    const model = create(three(), { title: "Draft", publish: false, now: at(2) });
    expect(titles(model).at(-1)).not.toBe("Draft");

    const published = apply(model, { kind: A.PUBLISH, ...target(model, "Draft") }, at(20));
    expect(titles(published)[0]).toBe("Draft");
  });
});
