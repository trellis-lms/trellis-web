"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_ACTIONS, CHAT_DELAY_MS, CHAT_ERRORS } from "@/entities/messaging/messaging.constants";
import { EMPTY_CHAT_DRAFT } from "@/entities/messaging/messaging.fixtures";
import { nextChatTime } from "@/entities/messaging/messaging.preview";
import { contactsOf, messagingView } from "@/entities/messaging/messaging.selectors";
import type { ChatCommand, ChatDraft, ChatError } from "@/entities/messaging/messaging.types";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";

/**
 * The viewer's messages on the shared sample store: the teacher in the teaching area, the signed-in
 * student in the learning area. Only the draft, the connection switches and the last error are local.
 */
export function useMessaging(area: AreaId) {
  const preview = useInstructorPreview();
  const viewerId = area === AREA_IDS.INSTRUCTOR ? preview.userId : preview.learnerIdentity.id;
  const model = messagingView(
    preview.model,
    viewerId,
    nextChatTime(preview.model.messaging, preview.classNow),
  );
  const contacts = contactsOf(preview.model, viewerId);
  const [drafts, setDrafts] = useState<Record<string, ChatDraft>>({});
  const [online, setOnline] = useState(true);
  const [failNext, setFailNext] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  function execute(command: ChatCommand) {
    const result = preview.applyChat(command, viewerId);
    setError(result.ok ? null : result.error);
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
  function resetSimulation() {
    setOnline(true);
    setFailNext(false);
    setError(null);
  }
  return {
    model,
    contacts,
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
    resetSimulation,
  };
}
export type MessagingController = ReturnType<typeof useMessaging>;
