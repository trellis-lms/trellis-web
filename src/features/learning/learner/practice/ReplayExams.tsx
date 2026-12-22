"use client";

import { ExamGames } from "../review/ExamGames";
import { ExamsToRevisit } from "../review/ExamsToRevisit";

/** Released papers worth another go, and the games built from them; loaded after the list, since the games bring their own code. */
export function ReplayExams() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ExamsToRevisit />
      <ExamGames />
    </div>
  );
}
