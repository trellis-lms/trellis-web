"use client";

import dynamic from "next/dynamic";
import { isReviewMocked } from "@/mocks/domains";
import { ReviewHomeLoading } from "./ReviewHomeLoading";
import { ReviewSessionLoading } from "./ReviewSessionLoading";

// Each mode loads only its own screens: the sample store (and its scheduler) never ships to the
// backend screens, and the backend screens never load with the sample ones.
const MockHome = dynamic(() => import("./LearnerReview").then((module) => module.LearnerReview));
const LiveHome = dynamic(() => import("./live/LiveReviewHome").then((module) => module.LiveReviewHome), {
  ssr: false,
  loading: () => <ReviewHomeLoading />,
});
const MockSession = dynamic(() =>
  import("./session/ReviewSessionPage").then((module) => module.ReviewSessionPage),
);
const LiveSession = dynamic(
  () => import("./live/LiveReviewSession").then((module) => module.LiveReviewSession),
  { ssr: false, loading: () => <ReviewSessionLoading /> },
);

export function ReviewHomeSwitch() {
  return isReviewMocked() ? <MockHome /> : <LiveHome />;
}

export function ReviewSessionSwitch() {
  return isReviewMocked() ? <MockSession /> : <LiveSession />;
}
