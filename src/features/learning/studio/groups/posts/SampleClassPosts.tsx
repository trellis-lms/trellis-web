"use client";
import { useTranslations } from "next-intl";
import { POST_PAGE_SIZE } from "@/entities/classPosts/classPosts.constants";
import { CLASS_POST_ACTIONS as A } from "@/entities/instructor/classPosts/classPosts.constants";
import { postsOfClass, type ClassPostCommand } from "@/entities/instructor/classPosts/classPosts.preview";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { ClassPicker } from "./ClassPicker";
import { ClassPostsSection } from "./ClassPostsSection";
import type { PostActions, PostOutcome } from "./classPosts.types";

/** The posts of one class of the sample store. */
export function SampleClassPosts({ group }: { group: TeachingCohort }) {
  const tErrors = useTranslations("instructor.errors"),
    preview = useInstructorPreview();
  async function run(command: ClassPostCommand): Promise<PostOutcome> {
    const result = preview.applyClassPost(command, preview.generation);
    if (!result.ok) return { ok: false, reason: tErrors(result.error) };
    const postId = "postId" in command ? command.postId : undefined;
    return { ok: true, post: postsOfClass(result.model, group.id).find((post) => post.id === postId) };
  }
  const actions: PostActions = {
    create: (text, classIds, publish) => run({ kind: A.CREATE, ...text, classIds, publish }),
    edit: ({ id, version }, text) => run({ kind: A.EDIT, postId: id, expectedVersion: version, ...text }),
    publish: ({ id, version }) => run({ kind: A.PUBLISH, postId: id, expectedVersion: version }),
    setPinned: ({ id, version }, isPinned) =>
      run({ kind: A.PIN, postId: id, expectedVersion: version, isPinned }),
    remove: ({ id, version }) => run({ kind: A.DELETE, postId: id, expectedVersion: version }),
  };
  const classes = preview.model.teachingCohorts
    .filter((item) => item.instructorId === group.instructorId && !item.personal.archived)
    .map(({ id, name, members }) => ({ id, name, students: members.length }));
  return (
    <ClassPostsSection
      classId={group.id}
      isReadOnly={group.personal.archived}
      actions={actions}
      renderPicker={(props) => <ClassPicker classes={classes} {...props} />}
    >
      {(renderPosts) => (
        <PagedList items={postsOfClass(preview.model, group.id)} pageSize={POST_PAGE_SIZE}>
          {renderPosts}
        </PagedList>
      )}
    </ClassPostsSection>
  );
}
