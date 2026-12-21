"use client";

import { ExamGames } from "../ExamGames";
import { ExamsToRevisit } from "../ExamsToRevisit";

/** The released papers worth another go, kept out of the card home's first load: the games bring their own code. */
export function ExamsTab() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <ExamsToRevisit />
      <ExamGames />
    </div>
  );
}
