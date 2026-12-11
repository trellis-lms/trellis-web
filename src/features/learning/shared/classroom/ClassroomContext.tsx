"use client";
import { createContext, useContext } from "react";
import type {
  ClassroomActor,
  ClassroomCommand,
  ClassroomOutcome,
} from "@/entities/learning/classroom/classroom.types";
import type { ClassroomView } from "@/entities/learning/classroom/classroom.selectors";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { AssessmentRuntimeValue } from "../assessment/AssessmentRuntimeContext";
export type ClassroomWorkspace = {
  actor: (area: ContentArea) => ClassroomActor;
  generation: (area: ContentArea) => string;
  sessions: (
    area: ContentArea,
  ) => { id: string; title: string; state: string; className: string; active: boolean }[];
  classes: { id: string; title: string }[];
  questions: (classId: string) => { id: string; title: string; version: number }[];
  poll: (
    id: string,
    area: ContentArea,
    generation: string,
    questionPage: number,
    exitPage: number,
    signal: AbortSignal,
  ) => Promise<ClassroomView>;
  run: (command: ClassroomCommand, generation: string, area: ContentArea) => Promise<ClassroomOutcome>;
  runtime: (area: ContentArea) => AssessmentRuntimeValue;
  failNextPoll: () => void;
  now: () => string;
};
export const ClassroomContext = createContext<ClassroomWorkspace | null>(null);
export function useClassroom() {
  const value = useContext(ClassroomContext);
  if (!value) throw new Error("Classroom requires the shared mock workspace");
  return value;
}
