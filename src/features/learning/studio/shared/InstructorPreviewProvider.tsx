"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createInstructorModel } from "@/entities/instructor/instructor.fixtures";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
} from "@/entities/instructor/instructor.constants";
import {
  instructorCan,
  instructorCanReadCourse,
  saveInstructorLesson,
} from "@/entities/instructor/instructor.preview";
import type {
  InstructorCourse,
  InstructorModel,
  InstructorOutcome,
  InstructorPersona,
  InstructorResult,
  LessonEdit,
  SaveInstructorLesson,
} from "@/entities/instructor/instructor.types";
import type { StudioLessonDraft } from "@/entities/learning/studio.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";

type LessonDraft = { value: LessonEdit; expectedRevision: number };
type InstructorContextValue = {
  model: InstructorModel;
  persona: InstructorPersona;
  setPersona: (value: InstructorPersona) => void;
  screen: ScreenState;
  setScreen: (value: ScreenState) => void;
  outcome: InstructorOutcome;
  setOutcome: (value: InstructorOutcome) => void;
  reset: () => void;
  generation: number;
  canRead: (record: InstructorCourse) => boolean;
  canEdit: boolean;
  selectedLesson: (record: InstructorCourse) => string | undefined;
  selectLesson: (record: InstructorCourse, id: string) => void;
  draftFor: (record: InstructorCourse, lesson: StudioLessonDraft) => LessonDraft;
  updateDraft: (record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) => void;
  reviewDraft: (record: InstructorCourse, lesson: StudioLessonDraft) => void;
  save: (command: SaveInstructorLesson, generation: number) => InstructorResult;
};
const InstructorContext = createContext<InstructorContextValue | null>(null);
function initialEdit(lesson: StudioLessonDraft): LessonEdit {
  return { ...lesson, duration: String(lesson.durationMinutes) };
}
const lessonKey = (slug: string, id: string) => `${slug}:${id}`;

export function InstructorPreviewProvider({ children }: { children: ReactNode }) {
  const [model, setModel] = useState(createInstructorModel);
  const current = useRef(model);
  const [persona, setPersonaState] = useState<InstructorPersona>(INSTRUCTOR_PERSONAS.INSTRUCTOR);
  const actor = useRef(persona);
  const [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY);
  const [outcome, setOutcomeState] = useState<InstructorOutcome>(INSTRUCTOR_OUTCOMES.SUCCESS);
  const nextOutcome = useRef(outcome);
  const [generation, setGeneration] = useState(0);
  const epoch = useRef(generation);
  const [drafts, setDrafts] = useState<Record<string, LessonDraft>>({});
  const [selected, setSelected] = useState<Record<string, string>>({});
  const canRead = (record: InstructorCourse) => instructorCanReadCourse(persona, record);
  const canEdit = instructorCan(persona, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE);
  function reset() {
    const next = createInstructorModel();
    current.current = next;
    setModel(next);
    setDrafts({});
    setSelected({});
    epoch.current += 1;
    setGeneration(epoch.current);
    setScreen(SCREEN_STATES.READY);
    nextOutcome.current = INSTRUCTOR_OUTCOMES.SUCCESS;
    setOutcomeState(INSTRUCTOR_OUTCOMES.SUCCESS);
  }
  function setPersona(value: InstructorPersona) {
    actor.current = value;
    setPersonaState(value);
    setDrafts({});
    epoch.current += 1;
    setGeneration(epoch.current);
  }
  function setOutcome(value: InstructorOutcome) {
    nextOutcome.current = value;
    setOutcomeState(value);
  }
  function draftFor(record: InstructorCourse, lesson: StudioLessonDraft): LessonDraft {
    return (
      drafts[lessonKey(record.course.slug, lesson.id)] ?? {
        value: initialEdit(lesson),
        expectedRevision: record.lessonRevisions[lesson.id] ?? record.revision,
      }
    );
  }
  function updateDraft(record: InstructorCourse, lesson: StudioLessonDraft, value: LessonEdit) {
    if (
      !instructorCanReadCourse(actor.current, record) ||
      !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)
    ) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record.course.slug, lesson.id);
      return {
        ...previous,
        [key]: {
          value,
          expectedRevision:
            previous[key]?.expectedRevision ?? record.lessonRevisions[lesson.id] ?? record.revision,
        },
      };
    });
  }
  function reviewDraft(record: InstructorCourse, lesson: StudioLessonDraft) {
    const latest = current.current.courses.find(
      (item) => item.course.slug === record.course.slug && instructorCanReadCourse(actor.current, item),
    );
    if (!latest || !instructorCan(actor.current, INSTRUCTOR_CAPABILITIES.CONTENT_WRITE)) {
      return;
    }
    const revision = latest.lessonRevisions[lesson.id];
    if (revision === undefined) {
      return;
    }
    setDrafts((previous) => {
      const key = lessonKey(record.course.slug, lesson.id);
      const draft = previous[key];
      return draft ? { ...previous, [key]: { ...draft, expectedRevision: revision } } : previous;
    });
  }
  function save(command: SaveInstructorLesson, expectedGeneration: number): InstructorResult {
    if (expectedGeneration !== epoch.current) {
      return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
    }
    const requestedOutcome = nextOutcome.current;
    setOutcome(INSTRUCTOR_OUTCOMES.SUCCESS);
    const result = saveInstructorLesson(current.current, command, {
      persona: actor.current,
      outcome: requestedOutcome,
    });
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
      setDrafts((previous) => {
        const target = lessonKey(command.courseSlug, command.lesson.id);
        return Object.fromEntries(Object.entries(previous).filter(([key]) => key !== target));
      });
    }
    return result;
  }
  return (
    <InstructorContext.Provider
      value={{
        model,
        persona,
        setPersona,
        screen,
        setScreen,
        outcome,
        setOutcome,
        reset,
        generation,
        canRead,
        canEdit,
        selectedLesson: (record) => selected[record.course.slug] ?? record.lessons[0]?.id,
        selectLesson: (record, id) => {
          if (canRead(record) && record.lessons.some((item) => item.id === id)) {
            setSelected((previous) => ({ ...previous, [record.course.slug]: id }));
          }
        },
        draftFor,
        updateDraft,
        save,
        reviewDraft,
      }}
    >
      {children}
    </InstructorContext.Provider>
  );
}
export function useOptionalInstructorPreview(): InstructorContextValue | null {
  return useContext(InstructorContext);
}
export function useInstructorPreview(): InstructorContextValue {
  const context = useOptionalInstructorPreview();
  if (!context) {
    throw new Error("Instructor preview requires its provider");
  }
  return context;
}
