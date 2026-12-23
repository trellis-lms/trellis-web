"use client";
import dynamic from "next/dynamic";
import { isInboxMocked } from "@/mocks/domains";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";

// Only one of the two is ever used: the sample one brings the whole sample store with it.
const MockInboxBell = dynamic(() => import("./MockInboxBell").then((mod) => mod.MockInboxBell));
const RemoteInboxBell = dynamic(() => import("./RemoteInboxBell").then((mod) => mod.RemoteInboxBell));

const IS_MOCKED = isInboxMocked();

/** The bell in the header: unread count, the latest items, and the way to the full inbox. */
export function InboxBell({ area }: { area: AreaId }) {
  if (area !== AREA_IDS.INSTRUCTOR && area !== AREA_IDS.LEARNER) return null;
  return IS_MOCKED ? <MockInboxBell area={area} /> : <RemoteInboxBell area={area} />;
}
