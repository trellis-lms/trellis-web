"use client";

import { createContext, useContext } from "react";
import type { QueryKey } from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { examAttemptsApi, type AttemptsClient } from "./examAttempts.api";

/** Whose attempts the screens below read and write. */
export type AttemptTaker = {
  client: AttemptsClient;
  /** What else shows this person's attempts and must be read again when one changes. */
  listsKey: QueryKey;
  /** A guest of an exam link has no account to sign out of. */
  isGuest?: boolean;
};

const STUDENT: AttemptTaker = { client: examAttemptsApi, listsKey: examRoundsKeys.all };

const AttemptTakerContext = createContext<AttemptTaker>(STUDENT);
/** The signed-in student, unless a page says otherwise (the link page for a guest). */
export const AttemptTakerProvider = AttemptTakerContext.Provider;
export const useAttemptTaker = () => useContext(AttemptTakerContext);
