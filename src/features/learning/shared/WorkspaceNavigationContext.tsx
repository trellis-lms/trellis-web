"use client";
import { createContext, useContext } from "react";
type WorkspaceNavigationValue = {
  markDirty: (key: string, value: boolean) => void;
  navigate: (href: string) => void;
};
export const WorkspaceNavigationContext = createContext<WorkspaceNavigationValue | null>(null);
export const useWorkspaceNavigation = () => useContext(WorkspaceNavigationContext);
