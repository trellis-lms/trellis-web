"use client";
import dynamic from "next/dynamic";
import { isLiveChallengeMocked } from "@/mocks/domains";

// Each mode loads only its own side: the sample room or the live connection.
const SampleLiveHost = dynamic(() => import("./SampleLiveHost").then((module) => module.SampleLiveHost));
const ServerLiveHost = dynamic(() => import("./ServerLiveHost").then((module) => module.ServerLiveHost));
const SampleLiveProjector = dynamic(() =>
  import("./SampleLiveProjector").then((module) => module.SampleLiveProjector),
);
const ServerLiveProjector = dynamic(() =>
  import("./ServerLiveProjector").then((module) => module.ServerLiveProjector),
);

export function LiveHostSwitch({ roomId }: { roomId: string }) {
  return isLiveChallengeMocked() ? <SampleLiveHost roomId={roomId} /> : <ServerLiveHost roomId={roomId} />;
}

export function LiveProjectorSwitch({ roomId }: { roomId: string }) {
  return isLiveChallengeMocked() ? (
    <SampleLiveProjector roomId={roomId} />
  ) : (
    <ServerLiveProjector roomId={roomId} />
  );
}
