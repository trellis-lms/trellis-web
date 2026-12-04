"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createAiModel } from "@/entities/adminAi/adminAi.fixtures";
import { applyAiCommand } from "@/entities/adminAi/adminAi.preview";
import type { AiCommand, AiModel, AiResult } from "@/entities/adminAi/adminAi.types";
import { useAdminContent } from "./AdminContentProvider";
import { useAdminPreview } from "./AdminPreviewProvider";

type AiContextValue = { model: AiModel; execute: (command: AiCommand) => AiResult };
const AiContext = createContext<AiContextValue | null>(null);

export function AdminAiProvider({ children }: { children: ReactNode }) {
  const preview = useAdminPreview();
  const content = useAdminContent();
  const [model, setModel] = useState(createAiModel);
  const modelRef = useRef(model);

  function execute(command: AiCommand): AiResult {
    const result = applyAiCommand(modelRef.current, command, {
      canUseSource: content.canUseSource,
      persona: preview.persona,
      can: preview.can,
      outcome: preview.takeOutcome(),
    });
    if (result.ok) {
      modelRef.current = result.model;
      setModel(result.model);
    }
    return result;
  }
  return <AiContext.Provider value={{ model, execute }}>{children}</AiContext.Provider>;
}

export function useAdminAi(): AiContextValue {
  const context = useContext(AiContext);
  if (!context) {
    throw new Error("Admin AI requires its provider");
  }
  return context;
}
