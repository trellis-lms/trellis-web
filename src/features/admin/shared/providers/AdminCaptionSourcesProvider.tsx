"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { createCaptionSourcesModel } from "@/entities/adminCaptionSources/captionSources.fixtures";
import { saveCaptionKey, saveCaptionPolicy } from "@/entities/adminCaptionSources/captionSources.preview";
import type {
  CaptionKeyResult,
  CaptionKeySave,
  CaptionPolicyResult,
  CaptionPolicySave,
  CaptionSourcesModel,
} from "@/entities/adminCaptionSources/captionSources.types";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { useAdminPreview } from "./AdminPreviewProvider";

type CaptionSourcesContextValue = {
  model: CaptionSourcesModel;
  save: (command: CaptionPolicySave) => CaptionPolicyResult;
  saveKey: (command: CaptionKeySave) => CaptionKeyResult;
};
const CaptionSourcesContext = createContext<CaptionSourcesContextValue | null>(null);

export function AdminCaptionSourcesProvider({ children }: { children: ReactNode }) {
  const preview = useAdminPreview();
  const [model, setModel] = useState(createCaptionSourcesModel);
  const modelRef = useRef(model);

  function save(command: CaptionPolicySave): CaptionPolicyResult {
    const result = saveCaptionPolicy(modelRef.current, command, {
      canWrite: preview.can(CAPABILITIES.SETTINGS_WRITE),
      outcome: preview.takeOutcome(),
    });
    if (result.model) {
      modelRef.current = result.model;
      setModel(result.model);
    }
    return result;
  }

  function saveKey(command: CaptionKeySave): CaptionKeyResult {
    const result = saveCaptionKey(modelRef.current, command, {
      canWrite: preview.can(CAPABILITIES.CAPTION_KEYS_WRITE),
      outcome: preview.takeOutcome(),
    });
    if (result.ok) {
      modelRef.current = result.model;
      setModel(result.model);
    }
    return result;
  }
  return (
    <CaptionSourcesContext.Provider value={{ model, save, saveKey }}>
      {children}
    </CaptionSourcesContext.Provider>
  );
}

export function useAdminCaptionSources(): CaptionSourcesContextValue {
  const context = useContext(CaptionSourcesContext);
  if (!context) {
    throw new Error("Caption sources require their provider");
  }
  return context;
}
