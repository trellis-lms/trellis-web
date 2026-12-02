"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createContentModel } from "@/entities/adminContent/adminContent.fixtures";
import { applyContentCommand, usableContentSource } from "@/entities/adminContent/adminContent.preview";
import type { ContentCommand, ContentModel, ContentResult } from "@/entities/adminContent/adminContent.types";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import type { ScopeId } from "@/entities/identityAdmin/identityAdmin.types";
import { useAdminPreview } from "./AdminPreviewProvider";

type ContentContextValue = {
  model: ContentModel;
  execute: (command: ContentCommand) => ContentResult;
  canUseSource: (id: string, version: number, scope: ScopeId) => boolean;
};

const ContentContext = createContext<ContentContextValue | null>(null);

export function AdminContentProvider({ children }: { children: ReactNode }) {
  const preview = useAdminPreview();
  const [model, setModel] = useState(createContentModel);
  const current = useRef(model);
  function canUseSource(id: string, version: number, scope: ScopeId) {
    const dataset = current.current.datasets.find((item) => item.id === id);
    return Boolean(
      preview.can(CAPABILITIES.DATASETS_READ) &&
      dataset &&
      dataset.scope === scope &&
      visibleScope(dataset.scope, preview.persona) &&
      usableContentSource(current.current, id, version),
    );
  }
  function execute(command: ContentCommand): ContentResult {
    const result = applyContentCommand(current.current, command, {
      persona: preview.persona,
      can: preview.can,
      outcome: preview.takeOutcome(),
    });
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
    }
    return result;
  }
  return (
    <ContentContext.Provider value={{ model, execute, canUseSource }}>{children}</ContentContext.Provider>
  );
}
export function useAdminContent(): ContentContextValue {
  const value = useContext(ContentContext);
  if (!value) {
    throw new Error("Admin content requires its provider");
  }
  return value;
}
