"use client";
import dynamic from "next/dynamic";
import type { TeachingCohort } from "@/entities/instructor/groups/teachingGroups.types";
import { liveQuestionsOf } from "@/entities/liveChallenge/liveChallenge.fromExam";
import { hostView, newSampleRoom } from "@/entities/liveChallenge/liveChallenge.sample";
import { addRoom, useSampleRooms } from "@/entities/liveChallenge/liveChallenge.sampleStore";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { randomId } from "@/shared/lib/id";
import { teacherExams } from "../assessments/catalog/examCatalog.utils";
import { ClassChallenges } from "./ClassChallenges";
import type { CreateChallenge } from "./CreateChallengeDialog";

// Most visits to a class only read, so the form loads when it is opened.
const CreateChallengeDialog = dynamic(
  () => import("./CreateChallengeDialog").then((module) => module.CreateChallengeDialog),
  { loading: () => null },
);

const ROOM_ID_PREFIX = "live-";

/** The live challenges of one class of the sample store, played from its own exams and roster. */
export function SampleClassChallenges({ group }: { group: TeachingCohort }) {
  const { model } = useInstructorPreview(),
    router = useRouter();
  const rooms = useSampleRooms().filter((room) => room.classId === group.id);
  const exams = teacherExams(model, group.instructorId).map(({ exam, latest, live }) => {
    const { questions, skippedCount } = liveQuestionsOf(model, exam.id);
    return {
      id: exam.id,
      title: latest.title,
      playableCount: questions.length,
      skippedCount,
      isAssigned: live > 0,
    };
  });
  function create({ examId, settings }: CreateChallenge) {
    const id = randomId(ROOM_ID_PREFIX);
    addRoom(
      newSampleRoom({
        id,
        classId: group.id,
        className: group.name,
        examTitle: exams.find((exam) => exam.id === examId)?.title ?? "",
        teacherName: group.instructorName,
        settings,
        ...liveQuestionsOf(model, examId),
        createdAt: Date.now(),
        members: group.members,
      }),
    );
    router.push(STUDIO_ROUTES.studioLiveChallenge(id));
  }
  return (
    <ClassChallenges
      rooms={rooms.map((room) => {
        // The list needs no running clock: everyone who joined counts, whatever the second.
        const { phase, playerCount } = hostView(room, Infinity);
        return {
          id: room.id,
          examTitle: room.examTitle,
          createdAt: new Date(room.createdAt).toISOString(),
          playerCount,
          phase,
        };
      })}
      isReadOnly={group.personal.archived}
      renderForm={(onClose) => <CreateChallengeDialog exams={exams} onCreate={create} onClose={onClose} />}
    />
  );
}
