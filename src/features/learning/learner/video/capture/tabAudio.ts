import { CAPTURE_ERRORS, type CaptureError } from "./capture.constants";

const PLANAR_FORMAT = "f32-planar";
const DENIED_ERRORS = ["NotAllowedError", "AbortError", "SecurityError"];

/** WebCodecs' track reader. Chromium-only, and missing from TypeScript's DOM library. */
type TrackProcessorConstructor = new (init: { track: MediaStreamTrack }) => {
  readable: ReadableStream<AudioData>;
};

/** Screen Capture options Chromium supports that TypeScript's DOM library does not declare yet. */
type TabShareOptions = DisplayMediaStreamOptions & {
  preferCurrentTab?: boolean;
  selfBrowserSurface?: "include" | "exclude";
  surfaceSwitching?: "include" | "exclude";
  systemAudio?: "include" | "exclude";
};

const TAB_SHARE_OPTIONS: TabShareOptions = {
  video: true,
  // Processing meant for a microphone would damage speech that is already clean. Local playback
  // is kept by default (suppressLocalAudioPlayback), so the learner still hears the video.
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  // Offer this tab first; it holds the player, and other tabs or screens have nothing to hear.
  preferCurrentTab: true,
  selfBrowserSurface: "include",
  surfaceSwitching: "exclude",
  systemAudio: "exclude",
};

export class TabAudioError extends Error {
  constructor(readonly code: CaptureError) {
    super(code);
  }
}

function trackProcessor(): TrackProcessorConstructor | undefined {
  const candidate: unknown = Reflect.get(globalThis, "MediaStreamTrackProcessor");
  // Typed by hand because the DOM library has no declaration; the shape is the WebCodecs spec's.
  return typeof candidate === "function" ? (candidate as TrackProcessorConstructor) : undefined;
}

/** Tab audio needs both a share dialog that offers it and a way to read raw frames. */
export function isTabAudioSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getDisplayMedia === "function" &&
    trackProcessor() !== undefined
  );
}

/**
 * Asks to share this tab with its audio. The video track is stopped at once: only sound is
 * needed, and the browser's "sharing this tab" bar stays as the visible sign of recording.
 */
export async function requestTabAudio(): Promise<MediaStreamTrack> {
  if (!isTabAudioSupported()) throw new TabAudioError(CAPTURE_ERRORS.UNSUPPORTED);
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia(TAB_SHARE_OPTIONS);
  } catch (error) {
    if (error instanceof DOMException && DENIED_ERRORS.includes(error.name)) {
      throw new TabAudioError(CAPTURE_ERRORS.DENIED);
    }
    throw new TabAudioError(CAPTURE_ERRORS.UNSUPPORTED);
  }
  for (const track of stream.getVideoTracks()) track.stop();
  const audio = stream.getAudioTracks()[0];
  if (!audio) throw new TabAudioError(CAPTURE_ERRORS.NO_AUDIO);
  return audio;
}

/**
 * Reads the track frame by frame, mixed down to mono, until it ends or `signal` aborts.
 * Resolves when reading stops.
 */
export async function readMonoFrames(
  track: MediaStreamTrack,
  signal: AbortSignal,
  onFrame: (samples: Float32Array, sampleRate: number) => void,
): Promise<void> {
  const Processor = trackProcessor();
  if (!Processor) throw new TabAudioError(CAPTURE_ERRORS.UNSUPPORTED);
  const reader = new Processor({ track }).readable.getReader();
  const cancel = () => void reader.cancel();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    while (!signal.aborted) {
      const { value: frame, done } = await reader.read();
      if (done) return;
      try {
        onFrame(toMono(frame), frame.sampleRate);
      } finally {
        frame.close();
      }
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

function toMono(frame: AudioData): Float32Array {
  const mono = new Float32Array(frame.numberOfFrames);
  const plane = new Float32Array(frame.numberOfFrames);
  for (let channel = 0; channel < frame.numberOfChannels; channel += 1) {
    frame.copyTo(plane, { planeIndex: channel, format: PLANAR_FORMAT });
    for (let index = 0; index < plane.length; index += 1) {
      mono[index] = (mono[index] ?? 0) + (plane[index] ?? 0);
    }
  }
  if (frame.numberOfChannels > 1) {
    for (let index = 0; index < mono.length; index += 1) {
      mono[index] = (mono[index] ?? 0) / frame.numberOfChannels;
    }
  }
  return mono;
}
