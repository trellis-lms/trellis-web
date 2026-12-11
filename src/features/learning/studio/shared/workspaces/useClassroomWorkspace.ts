"use client";
import { useRef } from "react";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { InstructorPreviewStore } from "../preview/useInstructorModel";
import type { ClassroomWorkspace } from "@/features/learning/shared/classroom/ClassroomContext";
import type { ClassroomActor } from "@/entities/learning/classroom/classroom.types";
import {
  classroomClass,
  classroomTeacher,
  classroomMember,
  classroomQuestionAllowed,
} from "@/entities/learning/classroom/classroom.access";
import { classroomView } from "@/entities/learning/classroom/classroom.selectors";
import {
  CLASSROOM_ERRORS as E,
  CLASSROOM_LIMITS as L,
} from "@/entities/learning/classroom/classroom.constants";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { assessmentRuntimeWorkspace } from "./useConnectedAssessmentWorkspace";
export function useClassroomWorkspace(
  store: InstructorPreviewStore,
  actor: (area: ContentArea) => ClassroomActor,
  learnerGeneration: () => number,
  now: () => string,
  prepare: (model: InstructorModel) => InstructorModel,
): ClassroomWorkspace {
  const failure = useRef(false),
    reads = useRef(new Map<string, { at: number; count: number }>());
  const generation = (area: ContentArea) =>
    `${store.getGeneration()}:${area === CONTENT_AREAS.LEARNING ? learnerGeneration() : 0}`;
  return {
    actor,
    generation,
    now,
    failNextPoll: () => {
      failure.current = true;
    },
    classes: store.model.teachingCohorts
      .filter((c) => classroomClass(store.model, c.id, actor(CONTENT_AREAS.TEACHING)))
      .map((c) => ({ id: c.id, title: c.name })),
    sessions: (area) =>
      store.model.assessmentSessions.flatMap((session) => {
        const a = actor(area),
          room =
            area === CONTENT_AREAS.TEACHING
              ? classroomTeacher(store.model, session.id, a)
              : classroomMember(store.model, session.id, a);
        if (!room) return [];
        return [
          {
            id: session.id,
            title: session.settings.name,
            state: session.state,
            className: store.model.teachingCohorts.find((c) => c.id === session.classId)?.name ?? "",
            active: session.state === "open" && Date.parse(a.now) < Date.parse(session.settings.closesAt),
          },
        ];
      }),
    questions: (classId) =>
      store.model.questionBank.flatMap((q) =>
        q.revisions
          .filter((r) => classroomQuestionAllowed(store.model, classId, r.id, actor(CONTENT_AREAS.TEACHING)))
          .map((r) => ({ id: r.id, title: r.payload.prompt, version: r.number })),
      ),
    poll: async (id, area, expected, questionPage, exitPage, signal) => {
      await Promise.resolve();
      if (signal.aborted || expected !== generation(area)) throw new Error(E.STALE);
      const a = actor(area),
        key = `${area}:${a.userId}:${id}`,
        time = Date.now(),
        previous = reads.current.get(key),
        window = previous && time - previous.at < L.MINUTE_MS ? previous : { at: time, count: 0 };
      if (window.count >= L.READS_PER_MINUTE) throw new Error(E.RATE);
      reads.current.set(key, { at: window.at, count: window.count + 1 });
      if (failure.current) {
        failure.current = false;
        throw new Error(E.POLL);
      }
      const view = classroomView(store.getModel(), id, a, questionPage, exitPage);
      if (!view) throw new Error(E.ACCESS);
      if (new TextEncoder().encode(JSON.stringify(view)).byteLength > L.PAYLOAD_BYTES)
        throw new Error(E.PAYLOAD);
      return view;
    },
    run: async (command, expected, area) => {
      const { applyClassroom } = await import("@/entities/learning/classroom/classroom.preview");
      if (expected !== generation(area)) return { ok: false, error: E.STALE };
      const result = applyClassroom(store.getModel(), command, actor(area));
      store.setOutcome("success");
      if (result.outcome.ok) store.commit(result.model);
      return result.outcome;
    },
    runtime: (area) =>
      assessmentRuntimeWorkspace(
        store,
        () => actor(area),
        () => generation(area),
        prepare,
        now,
      ),
  };
}
