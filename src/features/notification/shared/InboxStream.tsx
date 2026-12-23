"use client";

import { isInboxMocked } from "@/mocks/domains";
import { useInboxStream } from "../hooks/useInboxStream";

const IS_MOCKED = isInboxMocked();

/**
 * Holds the tab's live inbox stream. Mounted above the area shells, not by the bell: each area has
 * its own shell, and reopening on every area change piles up streams, because the backend counts a
 * closed one until its next heartbeat.
 */
export function InboxStream() {
  return IS_MOCKED ? null : <LiveStream />;
}

function LiveStream() {
  useInboxStream();
  return null;
}
