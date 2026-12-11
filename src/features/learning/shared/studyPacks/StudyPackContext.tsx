"use client";
import { createContext, useContext } from "react";
import type { LearningDocument } from "@/entities/instructor/materials/material.types";
import type {
  StudyPack,
  SavedPack,
  PackShare,
  PackCommand,
  PackResourceCommand,
  PackActor,
  PackError,
  PackItem,
} from "@/entities/learning/studyPacks/studyPack.types";
import type { PackView } from "@/entities/learning/studyPacks/studyPack.selectors";
import type { AssessmentRuntimeValue } from "../assessment/AssessmentRuntimeContext";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
export type PackOutcome =
  | { ok: true; packId?: string; shareId?: string; sessionId?: string; attemptId?: string }
  | { ok: false; error: PackError };
export type StudyPackContextValue = {
  generation: (area: ContentArea) => string;
  actor: (area: ContentArea) => PackActor;
  owned: (area: ContentArea) => StudyPack[];
  saved: (area: ContentArea) => SavedPack[];
  shares: (packId: string, area: ContentArea) => PackShare[];
  resources: (area: ContentArea) => LearningDocument[];
  savedView: (id: string, area: ContentArea) => { view: PackView; token: string } | null;
  candidates: (area: ContentArea) => { key: string; title: string; version: number; item: PackItem }[];
  run: (command: PackCommand, generation: string, area: ContentArea) => Promise<PackOutcome>;
  resource: (command: PackResourceCommand, generation: string, area: ContentArea) => Promise<PackOutcome>;
  checksum: (value: string) => Promise<string>;
  view: (packId: string, revisionId: string, area: ContentArea) => PackView | null;
  shared: (token: string, guest: boolean) => PackView | null;
  practice: (
    packId: string,
    revisionId: string,
    token: string | undefined,
    guestId: string | undefined,
    area: ContentArea,
  ) => Promise<PackOutcome>;
  workbookPractice: (
    id: string,
    revisionId: string,
    token: string | undefined,
    area: ContentArea,
  ) => Promise<PackOutcome>;
  runtime: (area: ContentArea) => AssessmentRuntimeValue;
  guestRuntime: (guestId: string) => AssessmentRuntimeValue;
  saveGuest: (token: string, guestId: string, area: ContentArea) => Promise<PackOutcome>;
  claimGuest: (area: ContentArea) => Promise<PackOutcome>;
};
export const StudyPackContext = createContext<StudyPackContextValue | null>(null);
export function useStudyPacks() {
  const value = useContext(StudyPackContext);
  if (!value) throw new Error("Study packs require the shared mock workspace");
  return value;
}
