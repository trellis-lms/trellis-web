"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import {
  CAPABILITIES,
  CONNECTIONS,
  OUTCOMES,
  PERSONAS,
  RECIPIENT_ID,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { createPreviewModel } from "@/entities/identityAdmin/identityAdmin.fixtures";
import {
  applyPreviewCommand,
  personaCapabilities,
  recipientCapabilities,
} from "@/entities/identityAdmin/identityAdmin.preview";
import type {
  AccessEvent,
  Capability,
  Connection,
  Outcome,
  Persona,
  PreviewCommand,
  PreviewModel,
  PreviewResult,
} from "@/entities/identityAdmin/identityAdmin.types";
import { SCREEN_STATES, type ScreenState } from "@/ui/layout/PageShell";

type RecipientSnapshot = { capabilities: Capability[]; revision: number; notifications: number };
type PreviewContextValue = {
  model: PreviewModel;
  persona: Persona;
  outcome: Outcome;
  screen: ScreenState;
  connection: Connection;
  recipient: RecipientSnapshot;
  resetToken: number;
  takeOutcome: () => Outcome;
  can: (capability: Capability) => boolean;
  setPersona: (value: Persona) => void;
  setOutcome: (value: Outcome) => void;
  setScreen: (value: ScreenState) => void;
  setConnection: (value: Connection) => void;
  execute: (command: PreviewCommand) => PreviewResult;
  reconcile: () => void;
  replayEvent: (stale: boolean) => void;
  reset: () => void;
  checkRecipient: () => boolean;
};
const PreviewContext = createContext<PreviewContextValue | null>(null);
const initialRecipient = (): RecipientSnapshot => ({ capabilities: [], revision: 1, notifications: 0 });

export function AdminPreviewProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("adminAccess");
  const showToast = useAppToast();
  const [model, setModel] = useState(createPreviewModel);
  const modelRef = useRef(model);
  const [persona, setPersona] = useState<Persona>(PERSONAS.ADMIN);
  const [outcome, setOutcome] = useState<Outcome>(OUTCOMES.SUCCESS);
  const [screen, setScreen] = useState<ScreenState>(SCREEN_STATES.READY);
  const [connection, setConnectionState] = useState<Connection>(CONNECTIONS.ONLINE);
  const [recipient, setRecipient] = useState<RecipientSnapshot>(initialRecipient);
  const [resetToken, setResetToken] = useState(0);
  const recipientRef = useRef(recipient);
  const capabilities = personaCapabilities(
    persona,
    connection === CONNECTIONS.EXPIRED ? [] : recipient.capabilities,
  );

  function deliver(event: AccessEvent, source: PreviewModel) {
    if (
      connection !== CONNECTIONS.ONLINE ||
      event.userId !== RECIPIENT_ID ||
      event.revision <= recipientRef.current.revision
    ) {
      return;
    }
    const next = {
      capabilities: recipientCapabilities(source),
      revision: source.revision,
      notifications: recipientRef.current.notifications + 1,
    };
    recipientRef.current = next;
    setRecipient(next);
    showToast({ body: t("preview.personalUpdate"), tone: TOAST_TONES.INFO, uniqueID: event.id });
  }
  function reconcile() {
    const next = {
      ...recipientRef.current,
      capabilities: recipientCapabilities(modelRef.current),
      revision: modelRef.current.revision,
    };
    recipientRef.current = next;
    setRecipient(next);
    setConnectionState(CONNECTIONS.ONLINE);
  }
  function execute(command: PreviewCommand): PreviewResult {
    const result = applyPreviewCommand(modelRef.current, command, persona, outcome);
    setOutcome(OUTCOMES.SUCCESS);
    if (result.ok) {
      modelRef.current = result.model;
      setModel(result.model);
      const event = result.model.events.at(-1);
      if (event) {
        deliver(event, result.model);
      }
    }
    return result;
  }
  function reset() {
    setResetToken((current) => current + 1);
    const next = createPreviewModel();
    modelRef.current = next;
    setModel(next);
    const snapshot = initialRecipient();
    recipientRef.current = snapshot;
    setRecipient(snapshot);
    setPersona(PERSONAS.ADMIN);
    setOutcome(OUTCOMES.SUCCESS);
    setScreen(SCREEN_STATES.READY);
    setConnectionState(CONNECTIONS.ONLINE);
  }
  const value: PreviewContextValue = {
    model,
    persona,
    outcome,
    screen,
    connection,
    recipient,
    resetToken,
    takeOutcome: () => {
      setOutcome(OUTCOMES.SUCCESS);
      return outcome;
    },
    setPersona,
    setOutcome,
    setScreen,
    execute,
    reset,
    reconcile,
    can: (capability) => capabilities.includes(capability),
    setConnection: (value) => {
      if (value === CONNECTIONS.ONLINE) {
        reconcile();
      } else {
        setConnectionState(value);
      }
    },
    replayEvent: (stale) => {
      const event = modelRef.current.events.findLast((item) => item.userId === RECIPIENT_ID);
      if (event) {
        deliver(stale ? { ...event, revision: 0 } : event, modelRef.current);
      }
    },
    checkRecipient: () =>
      connection !== CONNECTIONS.EXPIRED &&
      recipientCapabilities(modelRef.current).includes(CAPABILITIES.COURSE_CREATE),
  };
  return <PreviewContext.Provider value={value}>{children}</PreviewContext.Provider>;
}
export function useAdminPreview(): PreviewContextValue {
  const context = useContext(PreviewContext);
  if (!context) {
    throw new Error("Admin preview requires its provider");
  }
  return context;
}
