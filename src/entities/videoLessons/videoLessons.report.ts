import type { SentenceFigures } from "@/entities/instructor/videoLessons/videoLessons.selectors";
import type { VideoProgress } from "@/entities/instructor/videoLessons/videoLessons.types";
import { toSentenceWork } from "./videoLessons.mappers";
import type { AssignmentStudentDto, VideoAssignmentDetailDto } from "./videoLessons.types";

export const toSentenceFigures = (sentences: VideoAssignmentDetailDto["sentences"]): SentenceFigures[] =>
  sentences.map(({ cueIndex, practised, hard, weak, dictationAverage }) => ({
    cueIndex,
    practised,
    hard,
    weak,
    dictation: dictationAverage,
  }));

/** Mean over the sentences somebody wrote, or undefined before anybody did. */
export function dictationMean(sentences: readonly SentenceFigures[]): number | undefined {
  const scores = sentences.flatMap((item) => item.dictation ?? []);
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : undefined;
}

/** One student's sentences as the result drawer reads them; the server counts saved words, not which. */
export const toStudentProgress = (assignmentId: string, dto: AssignmentStudentDto): VideoProgress => ({
  assignmentId,
  learnerId: dto.student.studentId,
  ...toSentenceWork(dto.sentences),
  savedWordIds: [],
  updatedAt: dto.student.finishedAt ?? "",
});
