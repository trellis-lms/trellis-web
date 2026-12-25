"use client";

import dynamic from "next/dynamic";
import { isInboxMocked } from "@/mocks/domains";

// Every signed-in page mounts it and none waits for it, so it loads after the page.
const LiveInboxStream = dynamic(() => import("./LiveInboxStream").then((module) => module.LiveInboxStream), {
  ssr: false,
});

const IS_MOCKED = isInboxMocked();

/**
 * Holds the tab's live inbox stream. Mounted above the area shells, not by the bell: each area has
 * its own shell, and reopening on every area change piles up streams, because the backend counts a
 * closed one until its next heartbeat.
 */
export function InboxStream() {
  return IS_MOCKED ? null : <LiveInboxStream />;
}
