"use client";
import { useLearnerRounds } from "../assignments/useLearnerRounds";
import { ResultsView } from "./ResultsView";

/** The hand-ins of the sample store. */
export function ResultsPage() {
  const { available, results } = useLearnerRounds();
  return <ResultsView isAvailable={available} results={results} />;
}
