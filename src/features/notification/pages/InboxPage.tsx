"use client";
import dynamic from "next/dynamic";
import { isInboxMocked } from "@/mocks/domains";
import type { AreaId } from "@/shared/navigation/appAreas.types";

// Only one of the two is ever used. The sample one derives its items from the whole sample store,
// which exists only in the browser.
const MockInboxPage = dynamic(() => import("./MockInboxPage").then((mod) => mod.MockInboxPage), {
  ssr: false,
});
const RemoteInboxPage = dynamic(() => import("./RemoteInboxPage").then((mod) => mod.RemoteInboxPage));

const IS_MOCKED = isInboxMocked();

/** The whole inbox of the area's viewer; the bell's "See all" opens it. */
export function InboxPage({ area }: { area: AreaId }) {
  return IS_MOCKED ? <MockInboxPage area={area} /> : <RemoteInboxPage area={area} />;
}
