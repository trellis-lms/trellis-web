export const PRONUNCIATION_MODES = {
  AVAILABLE: "available",
  DENIED: "denied",
  NO_DEVICE: "noDevice",
  NO_AUDIO: "noAudio",
  INVALID: "invalid",
  UNAVAILABLE: "unavailable",
  INSUFFICIENT: "insufficient",
} as const;
export const PRONUNCIATION_STATES = {
  READY: "ready",
  RECORDING: "recording",
  PREVIEW: "preview",
  PROCESSING: "processing",
  FEEDBACK: "feedback",
} as const;
export const PRONUNCIATION_ACTIONS = {
  SUBMIT: "pronunciationSubmit",
  REMOVE: "pronunciationRemove",
} as const;
export const PRONUNCIATION_FOCUS = ["whole", "phrase"] as const;
