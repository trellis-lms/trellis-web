"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_ACTIONS, CHAT_DELAY_MS, CHAT_ERRORS } from "@/entities/messaging/messaging.constants";
import { createMessagingModel, EMPTY_CHAT_DRAFT } from "@/entities/messaging/messaging.fixtures";
import { applyChatCommand } from "@/entities/messaging/messaging.preview";
import type { ChatCommand, ChatDraft, ChatError, MessagingModel } from "@/entities/messaging/messaging.types";

export function useMessaging() {
  const [model, setModel] = useState(createMessagingModel);
  const current = useRef(model);
  const [drafts, setDrafts] = useState<Record<string, ChatDraft>>({});
  const [online, setOnline] = useState(true);
  const [failNext, setFailNext] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const [typing, setTyping] = useState<string | null>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  function execute(command: ChatCommand) {
    const result = applyChatCommand(current.current, command);
    if (result.ok) {
      current.current = result.model;
      setModel(result.model);
      setError(null);
    } else {
      setError(result.error);
    }
    return result;
  }
  function updateDraft(threadId: string, change: Partial<ChatDraft>) {
    setDrafts((previous) => ({
      ...previous,
      [threadId]: { ...(previous[threadId] ?? EMPTY_CHAT_DRAFT), ...change },
    }));
  }
  async function finish(messageId: string, success: boolean) {
    const epoch = generation.current;
    await new Promise<void>((resolve) => setTimeout(resolve, CHAT_DELAY_MS));
    if (generation.current !== epoch) {
      return;
    }
    execute({ kind: CHAT_ACTIONS.SETTLE, messageId, success });
    if (!success) {
      setError(online ? CHAT_ERRORS.FAILED : CHAT_ERRORS.OFFLINE);
    }
  }
  function send(threadId: string) {
    const result = execute({
      kind: CHAT_ACTIONS.SEND,
      threadId,
      draft: drafts[threadId] ?? EMPTY_CHAT_DRAFT,
    });
    if (!result.ok || !result.messageId) {
      return;
    }
    const success = online && !failNext;
    setFailNext(false);
    updateDraft(threadId, EMPTY_CHAT_DRAFT);
    void finish(result.messageId, success);
  }
  function retry(messageId: string) {
    const result = execute({ kind: CHAT_ACTIONS.RETRY, messageId });
    if (result.ok) {
      const success = online && !failNext;
      setFailNext(false);
      void finish(messageId, success);
    }
  }
  function reset() {
    generation.current += 1;
    const next: MessagingModel = createMessagingModel();
    current.current = next;
    setModel(next);
    setDrafts({});
    setOnline(true);
    setFailNext(false);
    setTyping(null);
    setError(null);
  }
  return {
    model,
    drafts,
    updateDraft,
    execute,
    send,
    retry,
    error,
    setError,
    online,
    setOnline,
    failNext,
    setFailNext,
    typing,
    setTyping,
    reset,
  };
}
export type MessagingController = ReturnType<typeof useMessaging>;
