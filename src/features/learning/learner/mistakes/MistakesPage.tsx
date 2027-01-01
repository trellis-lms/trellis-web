"use client";

import dynamic from "next/dynamic";
import { MistakesLoading } from "./MistakesLoading";

// Reading the misses out of papers, sets and videos brings their code; the route loads only this shell first.
const MistakesContent = dynamic(() => import("./MistakesContent").then((mod) => mod.MistakesContent), {
  ssr: false,
  loading: () => <MistakesLoading />,
});

export function MistakesPage() {
  return <MistakesContent />;
}
