"use client";
import { useRef, useState } from "react";
import type { PrepCommand, PrepOutcome } from "@/entities/learning/personalization/examPrep.types";
import { PREP_IDS } from "@/entities/learning/personalization/examPrep.constants";
import { randomId } from "@/shared/lib/id";
import { usePersonalPrep } from "./PersonalPrepContext";
type WithoutId<T> = T extends { commandId: string } ? Omit<T, "commandId"> : never;
export function usePrepAction() {
  const prep = usePersonalPrep(),
    busy = useRef(false),
    [pending, setPending] = useState(false),
    [result, setResult] = useState<PrepOutcome | null>(null);
  return {
    pending,
    result,
    clear: () => setResult(null),
    run: async (input: WithoutId<PrepCommand>) => {
      if (busy.current) return null;
      busy.current = true;
      setPending(true);
      setResult(null);
      try {
        const next = await prep.run({ ...input, commandId: randomId(PREP_IDS.REQUEST) }, prep.generation);
        setResult(next);
        return next;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
  };
}
