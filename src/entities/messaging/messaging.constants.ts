export const MESSAGE_STATES = {
  SENDING: "sending",
  SENT: "sent",
  DELIVERED: "delivered",
  READ: "read",
  ERROR: "error",
} as const;
export const MESSAGE_SENDERS = { SELF: "self", PEER: "peer" } as const;
/** A thread is the whole class or one teacher with one student; each value is also an i18n key segment. */
export const CONVERSATION_KINDS = { CLASS: "class", DIRECT: "direct" } as const;
/** Who the other side of a thread is, for the viewer; each value is also an i18n key segment. */
export const PEER_ROLES = { TEACHER: "teacher", STUDENT: "student" } as const;
/** Thread ids are made from the class or the two people, so a thread can be opened before it is stored. */
export const THREAD_ID_PREFIXES = { CLASS: "class-", DIRECT: "direct-" } as const;
export const MEDIA_KINDS = { IMAGE: "image", GIF: "gif", STICKER: "sticker" } as const;
export const CHAT_ACTIONS = {
  SEND: "send",
  SETTLE: "settle",
  RETRY: "retry",
  EDIT: "edit",
  RECALL: "recall",
  HIDE: "hide",
  REACT: "react",
  SAVE: "save",
  START: "start",
  OPEN: "open",
  PIN: "pin",
  MUTE: "mute",
  RECEIPTS: "receipts",
} as const;
export const CHAT_ERRORS = {
  REQUIRED: "required",
  LENGTH: "length",
  MEDIA: "media",
  NOT_FOUND: "notFound",
  FORBIDDEN: "forbidden",
  STATE: "state",
  EXPIRED: "expired",
  BUSY: "busy",
  REPLY: "reply",
  OFFLINE: "offline",
  FAILED: "failed",
  CLIPBOARD: "clipboard",
} as const;
export const CHAT_FILTERS = { ALL: "all", UNREAD: "unread", PINNED: "pinned" } as const;
export const CHAT_VIEWS = { ALL: "all", SAVED: "saved", MEDIA: "media" } as const;
export const CHAT_PICKERS = { IMAGE: "image", GIF: "gif", STICKER: "sticker", EMOJI: "emoji" } as const;
export const CHAT_REACTIONS = { LIKE: "like", HEART: "heart", CELEBRATE: "celebrate" } as const;
export const CHAT_REACTION_SYMBOLS = { like: "👍", heart: "❤️", celebrate: "🎉" } as const;
export const CHAT_DELAY_MS = 500;
export const CHAT_RECALL_WINDOW_MS = 15 * 60 * 1000;
export const CHAT_TEXT_LIMIT = 2000;
export const CHAT_MAX_MEDIA = 4;
export const CHAT_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const CHAT_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const CHAT_IMAGE_ACCEPT = CHAT_IMAGE_MIME_TYPES.join(",");
export const CHAT_HISTORY_BATCH = 20;
export const CHAT_GIF_URL = "/images/messaging/study-celebration.gif";
export const CHAT_GIF_POSTER = "/images/messaging/study-celebration.png";
export const CHAT_PREVIEW_WIDTH = "44rem";
export const CHAT_SECOND_MS = 1000;

export const CHAT_PRESET_IDS = {
  CELEBRATION: "study-celebration",
  ENCOURAGE: "sticker-encourage",
  WELL_DONE: "sticker-well-done",
  THANKS: "sticker-thanks",
  STUDY: "sticker-study",
} as const;

export const CHAT_PICKER_WIDTH = "28rem";

export const CHAT_GIF_MIME_TYPE = "image/gif";
