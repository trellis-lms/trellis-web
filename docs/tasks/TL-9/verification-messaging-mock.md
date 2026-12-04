# Chat C0–C3 — Human messaging mock

Owner-requested extension recorded in [the canonical plan](../../../../trellis-backend/docs/tasks/TL-9/plan-messaging-mock-ui.md).
Baseline: `d1f5c1c`. This replaces the disabled latest-message screen at
`/[locale]/learn/messages`; protected authentication and the shared LearningShell remain.

## Behavior

Typed fixture inbox and complete transcripts, thread drafts, text/media-only messages,
pending/sent/delivered/read/failure status, retry of the same message, reply, edit, recall,
local hide, reactions, saved/media views, search, pin/mute and receipt display preference.
Peer delivery/read/typing/arrival are explicit simulation controls, not invented live status.
Recall clears body/media/reactions/saved state and quote previews resolve the current source.
Edit/recall enforce ownership, successful state and the named 15-minute demonstration window.

Images use the Astryx FileInput and temporary browser object URLs, with supported MIME/size/count
checks. URLs are released on draft removal, recall, reset and unmount. GIFs use a bundled original
fixture and poster, playing only after explicit activation. Stickers are small structured demo
presets with accessible names. No external GIF/sticker service, upload or storage is used.

## Design and responsiveness

The owner rejected the initial large layout. The current version uses compact Astryx Chat/List
components and controls, semantic tokens, a single-row composer and small unframed stickers.
Search/filter controls expand on demand. Short locale-aware times preserve full dates through
semantic time/title text. Bubble widths respect the available column, including avatar space;
quoted replies wrap without extending outside the transcript. Mobile has one pane and Back;
the shared LearningShell menu opens as an Astryx drawer from the right.

Conversation, media/action/contact dialogs, scenario controls and the drawer load when needed.
Only the active Astryx locale dictionary is passed from the server for Chat. Bundle limits were
not changed; the final build's initial Chat JavaScript is approximately 435 KiB gzip, with warnings
but no hard budget failures.

## Verification evidence

- Contracts, typecheck, lint, Prettier, 76 existing tooling tests, locale parity, production build
  and bundle gate pass. Feature tests were not added under T5. Astryx doctor has no failures;
  its generic native-markup warning is evaluated under the repository's semantic HTML/token rules.
- Browser: vi/en/zh, light/dark, 375px phone, 768px tablet and desktop. Checked transcript geometry,
  not only document overflow. At 375px, message/log width and scroll width match after corrections;
  all own bubbles remain within their article, including long unbroken text and quoted replies.
- Exercised text send, Ctrl+Enter, draft switching, failed send/retry without duplicate message,
  simulated read, edit, quoted reply, recall with quote redaction, image-only send, local image
  preview, image recall, unsupported file rejection, GIF poster/play/pause and sticker send.
- Exercised search with no results, all five screen states, mobile inbox Back, right drawer and
  keyboard menu/dialog actions. Rechecked deferred conversation/GIF/dialog/scenario/drawer loading.
- During development, hot updates to message files needed reload; reloaded locale pages rendered
  correctly. The existing root theme-script warning on locale changes remains outside this change.

## Limits

Local demonstration only. No persistent conversations, real receipts, membership authorization,
attachment scanning/storage, recall delivery, notification delivery or realtime transport exists.
The 15-minute edit/recall window, 2,000-character limit, four media items and 5 MiB per file are
explicit demo defaults, not a backend contract. Refresh restores fixture data.
