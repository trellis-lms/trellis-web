"use client";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import { useLearnerRounds } from "../assignments/useLearnerRounds";
import { figuresOf, ResultGrid, ResultsView } from "./ResultsView";

/** The hand-ins of the sample store. */
export function ResultsPage() {
  const { available, results } = useLearnerRounds();
  return (
    <ResultsView isAvailable={available} figures={figuresOf(results)}>
      <PagedList items={results} pageSize={LIST_PAGE_SIZES.CARDS}>
        {(page) => <ResultGrid items={page} />}
      </PagedList>
    </ResultsView>
  );
}
