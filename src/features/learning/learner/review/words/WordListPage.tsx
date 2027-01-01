"use client";

import dynamic from "next/dynamic";
import { isReviewMocked } from "@/mocks/domains";
import { WordListLoading } from "./WordListLoading";

// The table, the selectors and the bulk bar are most of this route's weight; the route itself loads
// only this shell and fetches them next, so its first load stays near the app shell's size.
const WordListContent = dynamic(() => import("./WordListContent").then((mod) => mod.WordListContent), {
  ssr: false,
  loading: () => <WordListLoading />,
});

const LiveWordList = dynamic(() => import("../live/LiveWordList").then((mod) => mod.LiveWordList), {
  ssr: false,
  loading: () => <WordListLoading />,
});

export function WordListPage() {
  return isReviewMocked() ? <WordListContent /> : <LiveWordList />;
}
