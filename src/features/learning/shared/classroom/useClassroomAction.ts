"use client";
import { useState } from "react";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import type { ClassroomCommand, ClassroomError } from "@/entities/learning/classroom/classroom.types";
import { CLASSROOM_ERRORS } from "@/entities/learning/classroom/classroom.constants";
import { useClassroom } from "./ClassroomContext";
export function useClassroomAction(area: ContentArea, refresh?: () => void) {
  const api = useClassroom(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<ClassroomError | null>(null),
    [saved, setSaved] = useState(false);
  return {
    busy,
    error,
    saved,
    run: async (command: ClassroomCommand) => {
      setBusy(true);
      setError(null);
      setSaved(false);
      try {
        const result = await api.run(command, api.generation(area), area);
        if (result.ok) {
          setSaved(true);
          refresh?.();
        } else {
          setError(result.error);
          refresh?.();
        }
        return result;
      } catch {
        setError(CLASSROOM_ERRORS.STATE);
        return null;
      } finally {
        setBusy(false);
      }
    },
  };
}
