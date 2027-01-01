"use client";

import dynamic from "next/dynamic";
import { MistakePracticeLoading } from "./MistakePracticeLoading";

const MistakePractice = dynamic(() => import("./MistakePractice").then((mod) => mod.MistakePractice), {
  ssr: false,
  loading: () => <MistakePracticeLoading />,
});

export function MistakePracticePage() {
  return <MistakePractice />;
}
