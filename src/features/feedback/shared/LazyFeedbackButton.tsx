"use client";

import dynamic from "next/dynamic";

/** The error pages are in every route's first load, so what the button needs arrives when it shows. */
export const LazyFeedbackButton = dynamic(
  () => import("./FeedbackButton").then((module) => module.FeedbackButton),
  { ssr: false },
);
