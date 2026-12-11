"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createOperationsModel } from "@/entities/adminOperations/adminOperations.fixtures";
import {
  activeRecovery,
  queueRecovery,
  transitionRecoveryJob,
} from "@/entities/adminOperations/adminOperations.preview";
import { OPERATIONS_FEATURES } from "@/entities/adminOperations/adminOperations.constants";
import type {
  JobTransition,
  OperationsModel,
  OperationsResult,
  RecoveryRequest,
} from "@/entities/adminOperations/adminOperations.types";
import { useAdminPreview } from "./AdminPreviewProvider";

type OperationsContextValue = {
  model: OperationsModel;
  queue: (request: RecoveryRequest) => OperationsResult;
  transition: (command: JobTransition) => OperationsResult;
  simulateProgressGap: () => void;
};
const OperationsContext = createContext<OperationsContextValue | null>(null);

export function AdminOperationsProvider({ children }: { children: ReactNode }) {
  const preview = useAdminPreview();
  const [model, setModel] = useState(createOperationsModel);
  const modelRef = useRef(model);
  function commit(result: OperationsResult): OperationsResult {
    if (result.ok) {
      modelRef.current = result.model;
      setModel(result.model);
    }
    return result;
  }
  const actor = () => ({ persona: preview.persona, can: preview.can, outcome: preview.takeOutcome() });
  return (
    <OperationsContext.Provider
      value={{
        model,
        queue: (request) => commit(queueRecovery(modelRef.current, request, actor())),
        transition: (command) => commit(transitionRecoveryJob(modelRef.current, command, actor())),
        simulateProgressGap: () => {
          const current = modelRef.current;
          const next: OperationsModel = {
            ...current,
            projections: current.projections.map((row) =>
              row.feature === OPERATIONS_FEATURES.PROGRESS &&
              !current.jobs.some((job) => job.target === row.id && activeRecovery(job))
                ? { ...row, indexedRevision: row.revision - 1 }
                : row,
            ),
          };
          modelRef.current = next;
          setModel(next);
        },
      }}
    >
      {children}
    </OperationsContext.Provider>
  );
}

export function useAdminOperations(): OperationsContextValue {
  const value = useContext(OperationsContext);
  if (!value) {
    throw new Error("Admin operations requires its provider");
  }
  return value;
}
