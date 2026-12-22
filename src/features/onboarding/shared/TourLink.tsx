"use client";

import dynamic from "next/dynamic";

// Sits on many pages and only on their empty state, so it stays out of their first load.
export const TourLink = dynamic(() => import("./TourLinkButton").then((mod) => mod.TourLinkButton), {
  ssr: false,
});
