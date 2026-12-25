"use client";

import dynamic from "next/dynamic";
import { HomeSkeleton } from "./HomeSkeleton";

// The home reads rounds, lessons and class figures; that code is one chunk loaded right after the
// route, which keeps the route's first load inside its size budget.
const TeachingHomePage = dynamic(() => import("./TeachingHomePage").then((mod) => mod.TeachingHomePage), {
  ssr: false,
  loading: () => <HomeSkeleton />,
});

export function TeachingHome() {
  return <TeachingHomePage />;
}
