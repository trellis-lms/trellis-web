import { expect, it } from "vitest";
import { POST_STATES } from "@/entities/classPosts/classPosts.constants";
import type { SampleClassPost } from "../../classPosts/classPosts.preview";
import { createInstructorModel } from "../../model/instructor.fixtures";
import type { InstructorModel } from "../../model/instructor.types";
import { INBOX_KINDS } from "../inbox.constants";
import { studentInbox, teacherInbox } from "../inbox.selectors";

const owner = { id: "teacher-1", name: "Sample Teacher" };
const NOW = "2026-01-10T00:00:00Z";

function storeWith(posts: Partial<SampleClassPost>[]) {
  const base = createInstructorModel("", owner);
  const [group] = base.teachingCohorts;
  const student = group?.members[0];
  if (!group || !student) throw new Error("The sample store has no class with a student");
  const model: InstructorModel = {
    ...base,
    classPosts: posts.map((post, index) => ({
      id: `post-${index + 1}`,
      classId: group.id,
      title: `Sample title ${index + 1}`,
      body: "Sample body",
      state: POST_STATES.PUBLISHED,
      createdAt: "2026-01-01T00:00:00Z",
      publishedAt: "2026-01-02T00:00:00Z",
      version: 1,
      ...post,
    })),
  };
  return { model, group, student };
}

const classPostItems = (items: ReturnType<typeof studentInbox>) =>
  items.filter((item) => item.kind === INBOX_KINDS.CLASS_POST);

it("tells a student of a published class post and opens that post", () => {
  const { model, group, student } = storeWith([{}]);

  expect(classPostItems(studentInbox(model, student.id, [], [], NOW))).toEqual([
    {
      id: `${INBOX_KINDS.CLASS_POST}:post-1`,
      kind: INBOX_KINDS.CLASS_POST,
      at: "2026-01-02T00:00:00Z",
      href: "/learn/classes/posts/post-1",
      subject: "Sample title 1",
      context: group.name,
    },
  ]);
});

it("says nothing about a draft or a post dated after now", () => {
  const { model, student } = storeWith([
    { state: POST_STATES.DRAFT, publishedAt: undefined },
    { publishedAt: "2026-01-11T00:00:00Z" },
  ]);

  expect(classPostItems(studentInbox(model, student.id, [], [], NOW))).toEqual([]);
});

it("says nothing to someone outside the class, nor to the teacher who wrote it", () => {
  const { model } = storeWith([{}]);

  expect(classPostItems(studentInbox(model, "stranger", [], [], NOW))).toEqual([]);
  expect(classPostItems(teacherInbox(model, owner.id, NOW))).toEqual([]);
});
