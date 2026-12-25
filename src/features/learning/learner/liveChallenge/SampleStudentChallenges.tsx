"use client";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import { playerView } from "@/entities/liveChallenge/liveChallenge.sample";
import { useSampleRooms } from "@/entities/liveChallenge/liveChallenge.sampleStore";
import { StudentChallenges } from "./StudentChallenges";

export function SampleStudentChallenges({ classId, memberId }: { classId: string; memberId: string }) {
  const rooms = useSampleRooms().filter((room) => room.classId === classId);
  return (
    <StudentChallenges
      challenges={rooms
        .map((room) => {
          // The list only needs the state of the room, so its last change is a good enough moment.
          const view = playerView(room, memberId, room.turns.at(-1)?.preparedAt ?? Infinity);
          return {
            id: room.id,
            examTitle: room.examTitle,
            teacherName: room.teacherName,
            createdAt: new Date(room.createdAt).toISOString(),
            phase: view.phase,
            mine: view.me,
          };
        })
        .filter((item) => item.phase !== P.CANCELLED)}
    />
  );
}
