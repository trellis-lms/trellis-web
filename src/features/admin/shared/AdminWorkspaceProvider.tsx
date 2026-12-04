"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createWorkspaceModel } from "@/entities/adminWorkspace/adminWorkspace.fixtures";
import { SOURCE_STATES } from "@/entities/adminWorkspace/adminWorkspace.constants";
import { applyWorkspaceCommand } from "@/entities/adminWorkspace/adminWorkspace.preview";
import type {
  SourceState,
  WorkspaceCommand,
  WorkspaceModel,
  WorkspaceResult,
} from "@/entities/adminWorkspace/adminWorkspace.types";
import { useAdminPreview } from "./AdminPreviewProvider";
import { FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import type { ScopeId } from "@/entities/identityAdmin/identityAdmin.types";

type WorkspaceContextValue = {
  model: WorkspaceModel;
  source: SourceState;
  setSource: (value: SourceState) => void;
  execute: (command: WorkspaceCommand) => WorkspaceResult;
  scope: string;
  setScope: (value: string) => void;
  inScope: (scope: ScopeId) => boolean;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function AdminWorkspaceProvider({ children }: { children: ReactNode }) {
  const preview = useAdminPreview();
  const [model, setModel] = useState(createWorkspaceModel);
  const modelRef = useRef(model);
  const [source, setSource] = useState<SourceState>(SOURCE_STATES.CURRENT);
  const [scope, setScope] = useState<string>(FILTER_ALL);

  function execute(command: WorkspaceCommand): WorkspaceResult {
    const result = applyWorkspaceCommand(modelRef.current, command, {
      persona: preview.persona,
      can: preview.can,
      identity: preview.model,
      outcome: preview.takeOutcome(),
    });
    if (result.ok) {
      modelRef.current = result.model;
      setModel(result.model);
    }
    return result;
  }

  return (
    <WorkspaceContext.Provider
      value={{
        model,
        source,
        setSource,
        execute,
        scope,
        setScope,
        inScope: (value) => visibleScope(value, preview.persona) && (scope === FILTER_ALL || scope === value),
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useAdminWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("Admin workspace requires its provider");
  }
  return context;
}
