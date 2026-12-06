"use client";
import { useEffect, useRef, useState } from "react";
import { createClassroomPoller, type PollState } from "@/entities/learning/classroom/classroom.polling";
import { CLASSROOM_POLL_STATES } from "@/entities/learning/classroom/classroom.constants";
import type { ClassroomView } from "@/entities/learning/classroom/classroom.selectors";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { useClassroom } from "./ClassroomContext";
export function useClassroomPolling(id: string, area: ContentArea, questionPage: number, exitPage: number) {
  const api = useClassroom(),
    generation = api.generation(area),
    apiRef = useRef(api);
  useEffect(() => {
    apiRef.current = api;
  }, [api]);
  const [snapshot, setSnapshot] = useState<{ id: string; generation: string; value: ClassroomView } | null>(
      null,
    ),
    [state, setState] = useState<PollState>({ status: CLASSROOM_POLL_STATES.LOADING, delay: 0 });
  const control = useRef<ReturnType<typeof createClassroomPoller<ClassroomView>> | null>(null);
  useEffect(() => {
    const poller = createClassroomPoller({
      read: (signal) => apiRef.current.poll(id, area, generation, questionPage, exitPage, signal),
      value: (value) => setSnapshot({ id, generation, value }),
      state: setState,
      timer: (cb, ms) => setTimeout(cb, ms),
      cancel: (timer) => clearTimeout(timer),
    });
    control.current = poller;
    const visibility = () => {
      if (document.hidden) poller.pause();
      else poller.start();
    };
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      poller.stop();
      control.current = null;
    };
  }, [id, area, generation, questionPage, exitPage]);
  return {
    view: snapshot?.id === id && snapshot.generation === generation ? snapshot.value : null,
    state,
    refresh: () => {
      if (!document.hidden) control.current?.refresh();
    },
  };
}
