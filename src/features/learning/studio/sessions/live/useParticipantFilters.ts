"use client";
import {
  PAPER_STATUS,
  PARTICIPANT_ENTRIES,
  PARTICIPANT_STATUS,
} from "@/entities/examRounds/examRounds.constants";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";

export const PARTICIPANT_QUERY = {
  SEARCH: "q",
  CLASS: "class",
  ENTRY: "from",
  STATUS: "status",
  PAPER: "paper",
} as const;

/** A hand-edited address may hold anything; only known values reach the server. */
function known<Value extends string>(raw: string | null, values: Readonly<Record<string, Value>>) {
  return Object.values(values).find((value) => value === raw);
}

export function useParticipantFilters() {
  const { params, write, clear } = useUrlFilters(PARTICIPANT_QUERY);
  return {
    filters: {
      q: params.get(PARTICIPANT_QUERY.SEARCH) ?? undefined,
      classId: params.get(PARTICIPANT_QUERY.CLASS) ?? undefined,
      entry: known(params.get(PARTICIPANT_QUERY.ENTRY), PARTICIPANT_ENTRIES),
      status: known(params.get(PARTICIPANT_QUERY.STATUS), PARTICIPANT_STATUS),
      paper: known(params.get(PARTICIPANT_QUERY.PAPER), PAPER_STATUS),
    },
    write,
    clear,
  };
}
export type ParticipantFilters = ReturnType<typeof useParticipantFilters>["filters"];
