"use client";
import { WIRE_PHASES } from "@/entities/liveChallenge/liveChallenge.api.constants";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import { useMyClassChallenges } from "@/entities/liveChallenge/liveChallenge.queries";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { StudentChallenges } from "./StudentChallenges";

/** An extra on the class page: while it loads or when it fails, the page simply goes without it. */
export function ServerStudentChallenges({ classId }: { classId: string }) {
  const challenges = useMyClassChallenges(classId);
  useAllPages(challenges);
  return (
    <StudentChallenges
      challenges={(challenges.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map(({ challenge, mine }) => ({
          id: challenge.id,
          examTitle: challenge.examTitle,
          teacherName: challenge.teacherName,
          createdAt: challenge.createdAt,
          phase: WIRE_PHASES[challenge.phase],
          mine: mine ? { rank: mine.rank ?? null, points: mine.points } : null,
        }))
        .filter((item) => item.phase !== P.CANCELLED)}
    />
  );
}
