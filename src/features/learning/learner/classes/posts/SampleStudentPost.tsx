"use client";
import { postsForStudent } from "@/entities/instructor/classPosts/classPosts.preview";
import { useStudentClasses } from "../useStudentClasses";
import { StudentPostMissing, StudentPostView } from "./StudentPostView";

/** One post of the sample store, as the signed-in student reads it. */
export function SampleStudentPost({ postId }: { postId: string }) {
  const { preview, memberId } = useStudentClasses();
  const post = preview && postsForStudent(preview.model, memberId).find((item) => item.id === postId);
  return post ? <StudentPostView post={post} /> : <StudentPostMissing />;
}
