"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { buildExercise } from "@/entities/learning/videoPractice/exerciseRegistry";
import { EXERCISE_KINDS } from "@/entities/learning/videoPractice/videoPractice.constants";
import type { ExerciseKind } from "@/entities/learning/videoPractice/videoPractice.types";
import type { ExerciseProps } from "./exercise.types";

function ExerciseSkeleton() {
  const t = useTranslations("videoPractice");
  return <Skeleton className="h-56 w-full rounded-card" aria-label={t("loading")} />;
}
const loading = () => <ExerciseSkeleton />;
const ListenRepeat = dynamic(() => import("./ListenRepeatExercise"), { ssr: false, loading });
const Shadowing = dynamic(() => import("./ShadowingExercise"), { ssr: false, loading });
const Dictation = dynamic(() => import("./DictationExercise"), { ssr: false, loading });
const Cloze = dynamic(() => import("./ClozeExercise"), { ssr: false, loading });

export type ExerciseViewProps = Omit<ExerciseProps, "item"> & { kind: ExerciseKind; blanks?: number };

/** Shows one sentence as the kind asked for. The video page and the review session both go through here. */
export function ExerciseView({ kind, blanks, ...props }: ExerciseViewProps) {
  const { text, startMs, endMs, language, pieces } = props.sentence;
  const item = useMemo(
    () => buildExercise(kind, { text, startMs, endMs, language, pieces }, blanks),
    [kind, text, startMs, endMs, language, pieces, blanks],
  );
  switch (item.kind) {
    case EXERCISE_KINDS.LISTEN_REPEAT:
      return <ListenRepeat {...props} item={item} />;
    case EXERCISE_KINDS.SHADOWING:
      return <Shadowing {...props} item={item} />;
    case EXERCISE_KINDS.DICTATION:
      return <Dictation {...props} item={item} />;
    case EXERCISE_KINDS.CLOZE:
      return <Cloze {...props} item={item} />;
  }
}
