"use client";
import { LiveProjector } from "./LiveProjector";
import { useSampleHost } from "./useSampleHost";

export function SampleLiveProjector({ roomId }: { roomId: string }) {
  const { room, now } = useSampleHost(roomId);
  return <LiveProjector room={room} now={now} />;
}
