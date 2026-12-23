"use client";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/entities/auth/auth.session";
import { INBOX_API, INBOX_CHANGED_EVENT, INBOX_RECONNECT_MS } from "@/entities/inbox/inbox.constants";
import { inboxKeys } from "@/entities/inbox/inbox.queries";

/**
 * Keeps one live stream open while the caller is mounted (the header's bell, so one per tab). An
 * event only says that something changed; the count and any open list are then read as usual.
 *
 * The stream ends with the access token it was opened with, so it is reopened when the session is
 * refreshed. `EventSource` gives up for good on a refused request, so reconnecting is done here: the
 * count is read first, which is what refreshes a lapsed session.
 */
export function useInboxStream() {
  const queryClient = useQueryClient();
  const { signedIn, accessExpiresAt } = useSession();

  useEffect(() => {
    if (!signedIn) return;
    let source: EventSource | null = null;
    let timer: number | undefined;
    let delay: number = INBOX_RECONNECT_MS.FIRST;
    let isStopped = false;
    const reread = () => queryClient.invalidateQueries({ queryKey: inboxKeys.all });

    function open() {
      source = new EventSource(INBOX_API.STREAM);
      source.addEventListener("open", () => {
        delay = INBOX_RECONNECT_MS.FIRST;
      });
      source.addEventListener(INBOX_CHANGED_EVENT, () => void reread());
      source.addEventListener("error", () => {
        source?.close();
        timer = window.setTimeout(() => {
          void reread().finally(() => {
            if (!isStopped) open();
          });
        }, delay);
        delay = Math.min(delay * 2, INBOX_RECONNECT_MS.MAX);
      });
    }

    open();
    return () => {
      isStopped = true;
      window.clearTimeout(timer);
      source?.close();
    };
  }, [signedIn, accessExpiresAt, queryClient]);
}
