"use client";
import { LiveHostConsole } from "./LiveHostConsole";
import { useSampleHost } from "./useSampleHost";

export function SampleLiveHost({ roomId }: { roomId: string }) {
  return <LiveHostConsole {...useSampleHost(roomId)} />;
}
