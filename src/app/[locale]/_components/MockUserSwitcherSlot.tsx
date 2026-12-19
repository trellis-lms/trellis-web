"use client";

import dynamic from "next/dynamic";
import { mockedDomains, MOCK_DOMAIN } from "@/mocks/domains";

const MOCK_AUTH = mockedDomains().has(MOCK_DOMAIN.AUTH);

// Loaded on demand so the sample accounts never reach a build that talks to the real backend.
const MockUserSwitcher = dynamic(
  () => import("./MockUserSwitcher").then((module) => module.MockUserSwitcher),
  { ssr: false },
);

/** Where a header shows the sample-account picker; renders nothing outside mock mode. */
export function MockUserSwitcherSlot({ className }: { className?: string }) {
  return MOCK_AUTH ? <MockUserSwitcher className={className} /> : null;
}
