"use client";

import { useReducer } from "react";
import type { SavedWord, ShadowingAttempt, StudyNote } from "@/entities/learning/videoStudy/videoStudy.types";

/** Everything the learner produces during one visit. Held in memory only: nothing is persisted yet. */
export type VideoStudySession = {
  notes: StudyNote[];
  words: SavedWord[];
  /** Latest attempt per sentence, keyed by segment index. */
  attempts: Record<number, ShadowingAttempt>;
  /** Latest dictation accuracy (0-100) per sentence. */
  dictation: Record<number, number>;
  nextId: number;
};

type SessionAction =
  | { type: "noteAdded"; atMs: number; text: string }
  | { type: "noteRemoved"; id: string }
  | { type: "wordSaved"; word: Omit<SavedWord, "id"> }
  | { type: "wordRemoved"; id: string }
  | { type: "shadowed"; attempt: ShadowingAttempt }
  | { type: "dictated"; segmentIndex: number; accuracy: number };

const EMPTY_SESSION: VideoStudySession = { notes: [], words: [], attempts: {}, dictation: {}, nextId: 1 };

function reduce(state: VideoStudySession, action: SessionAction): VideoStudySession {
  switch (action.type) {
    case "noteAdded":
      return {
        ...state,
        nextId: state.nextId + 1,
        notes: [...state.notes, { id: String(state.nextId), atMs: action.atMs, text: action.text }].sort(
          (left, right) => left.atMs - right.atMs,
        ),
      };
    case "noteRemoved":
      return { ...state, notes: state.notes.filter((note) => note.id !== action.id) };
    case "wordSaved": {
      const exists = state.words.some(
        (word) =>
          word.word.toLowerCase() === action.word.word.toLowerCase() && word.startMs === action.word.startMs,
      );
      if (exists) return state;
      return {
        ...state,
        nextId: state.nextId + 1,
        words: [...state.words, { ...action.word, id: String(state.nextId) }],
      };
    }
    case "wordRemoved":
      return { ...state, words: state.words.filter((word) => word.id !== action.id) };
    case "shadowed":
      return { ...state, attempts: { ...state.attempts, [action.attempt.segmentIndex]: action.attempt } };
    case "dictated":
      return { ...state, dictation: { ...state.dictation, [action.segmentIndex]: action.accuracy } };
  }
}

export function useVideoStudySession() {
  const [session, dispatch] = useReducer(reduce, EMPTY_SESSION);
  return {
    session,
    addNote: (atMs: number, text: string) => dispatch({ type: "noteAdded", atMs, text }),
    removeNote: (id: string) => dispatch({ type: "noteRemoved", id }),
    saveWord: (word: Omit<SavedWord, "id">) => dispatch({ type: "wordSaved", word }),
    removeWord: (id: string) => dispatch({ type: "wordRemoved", id }),
    recordShadowing: (attempt: ShadowingAttempt) => dispatch({ type: "shadowed", attempt }),
    recordDictation: (segmentIndex: number, accuracy: number) =>
      dispatch({ type: "dictated", segmentIndex, accuracy }),
  };
}
