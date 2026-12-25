"use client";
import dynamic from "next/dynamic";
import { isLiveChallengeMocked } from "@/mocks/domains";

// Each mode loads only its own side: the sample room or the live connection.
const SampleLivePlayer = dynamic(() =>
  import("./SampleLivePlayer").then((module) => module.SampleLivePlayer),
);
const ServerLivePlayer = dynamic(() =>
  import("./ServerLivePlayer").then((module) => module.ServerLivePlayer),
);

export function LivePlayerSwitch({ roomId }: { roomId: string }) {
  return isLiveChallengeMocked() ? (
    <SampleLivePlayer roomId={roomId} />
  ) : (
    <ServerLivePlayer roomId={roomId} />
  );
}
