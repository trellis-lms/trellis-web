# TL-141 — Rich text authoring for course, lesson and assessment instructions

Jira: [TL-141 — [FE] Rich text authoring for course, lesson and assessment instructions](https://tama-nguyen.atlassian.net/browse/TL-141).

2026-12-04. Owner explicitly requested the missing rich text area/editor be added to the Instructor
plan. Status: **implementation checkpoint delivered; acceptance remains open**; Jira To Do verified today.
See [current implementation and remaining acceptance](implementation-rich-text-authoring.md). Parent:
[TL-3 — Course Authoring & Publishing](https://tama-nguyen.atlassian.net/browse/TL-3).
Baseline: web `f149576`. This is the new Instructor **I10**, separate from I11/TL-140 assessment
operations. Screenshots illustrate authoring capabilities, not a requirement to copy arbitrary HTML,
styles, travel/SEO fields, paid extras or another product's visual design.

## 1. Existing source and reuse

`studio/course/InstructorLessonEditor.tsx` uses an Astryx TextArea for description. CourseDraftForm
and StudioDetailsTab also use ordinary TextArea; the latter's published-summary lock is not a rich
text implementation. Draft/revision checks, failed-save retention, immutable course snapshots,
permission-scoped media and shared Studio chrome already exist and must remain authoritative.

Use one editor surface and thin feature adapters for:

- Course description/overview during creation and writable course-version editing (TL-16/19).
- Lesson content/description within the selected lesson and draft (TL-17/18/19).
- Assessment instructions and delivery notices (TL-28 and TL-140), without reusing that field for
  secret answer keys or automatically releasing solution guidance.

Do not replace short titles, durations, identifiers or a personal note with a rich editor.
Question stems/solutions and grading feedback are future consumers only if their content/access
policies are explicitly included; no blanket replacement across the repo.

## 2. Authoring experience

An editor section has a clear label, editable canvas, compact toolbar, formatting state and a
preview toggle. Tools need real behavior, active/disabled states and accessible names: paragraph
and headings, bold/italic/underline/strike, bullet/numbered lists, quotation, inline/code block,
undo/redo and link insertion/edit/removal. Add approved sample image selection with required alt
text and simple table insertion/editing once the initial text model works.

Use Trellis typography and semantic surfaces, restrained brand accents and standard Astryx
buttons/selectors/dialogs. Native editor content can use a schema-supported editing surface when
Astryx has no equivalent; layout/control wiring stays within the Design System. Arbitrary page
fonts/colors or pasted inline CSS do not override the product theme. Do not add a second global
reset or theme just for editing.

Preview shows exactly the allowed document content and media, with the learner's narrower access
when appropriate. Fullscreen/expanded mode retains the same draft and restores focus on close.
On 375px, essential tools remain visible and secondary tools move into a labelled Menu; labels,
canvas, dialogs and image/table controls cannot create horizontal page overflow. Formatting must
work by keyboard/touch, not hover alone. Check Chinese composition/IME and text selection.

Course content language is independent of interface locale. UI chrome is vi/en/zh; authored text
is not automatically translated. Separate per-language documents/tabs need a product/storage decision
before a working multilingual authoring claim.

## 3. Visual, source and content safety

Visual editing plus learner preview is the first checkpoint. The owner has supplied Visual/Code
references but has not selected a concrete engine or persisted format. Plan an advanced source mode
as a separate checkpoint; choose structured document JSON versus constrained HTML before coding.
If HTML is supported, use an explicit node/attribute/URL allowlist and a reviewed sanitizer on the
appropriate boundaries. Do not render unvalidated input with raw HTML or use regex as a sanitizer.
Reject active content, event handlers, script/unsafe URLs, arbitrary embeds/styles and unsupported
asset references. Source is data; source-mode text cannot execute.

Before converting Visual ↔ source, explain unsupported markup/formatting and preserve the original
draft until the user accepts any lossy conversion. Failed validation leaves the source available
to fix, never silently clears the editor. Plain text from existing fixtures must load safely as
text, with a documented migration path and semantic-empty validation (empty formatting is empty).
Document rendering must round-trip supported formatting through save, reload, version view and
preview. Published snapshots and historical assessment references are never overwritten.

Editor selection is an implementation decision: inspect current Astryx capability and maintained
React/Next.js APIs, accessibility, IME/history behavior, sanitizer strategy, schema/versioning,
licensing and route bundle cost. Prefer a maintained editor engine over hand-rolled deprecated
browser formatting commands. Record dependency/format tradeoffs before adding packages. No library,
new dependency or contract format is approved merely by this plan.

## 4. Media and links

Reuse the approved scoped asset library and TL-44 eligibility concepts. In the mock, pick sample
assets; no upload, public URL, external image fetch or publishing service is implied. Persist a
scoped reference and descriptive alt text rather than using a signed URL as durable content.
An unavailable/revoked resource must be redacted in editor preview, version preview and learner
view; an old cached excerpt/thumbnail cannot bypass access. Link insertion validates permitted
schemes and previews the destination; attachment/asset permissions remain separate.

Images/tables must fit the content column and preserve text alternatives. A table can scroll in its
own labelled content region if intrinsically wider, while the document/page remains responsive.
Future external media embeds require separate source/trust/consent rules; no iframe-by-URL shortcut.

## 5. Draft integration and failure behavior

Adopt the existing course/lesson/version identity and expected revision. Save uses the current
Instructor preview transition and records a permitted local action; do not fork a second persistence
store inside the editor. Keep dirty state and undo history scoped to document identity. Switching
lesson/version asks to keep/discard unsaved work or follows the already established provider draft
retention, with an explicit decision about undo-history scope. No derived-state useEffect chains.

Read-only persona, published snapshot and missing write permission disable all editing paths,
including source, media and keyboard commands. Failure preserves input/history. Stale revision shows
current stored content and an intentional reconcile flow; no auto-overwrite. Pending prevents duplicate
save, generation/identity/reset invalidates delayed actions and no success is shown for a canceled
mutation. Unknown/foreign document IDs have the same unavailable state.

Heavy editor/code/sanitizer packages are lazy-loaded only where needed in authoring. Learner and
search may use a lightweight renderer for the approved format; they must not import Instructor
editor providers, answer keys or author-only fixture data. No bundle budget increase to fit the
feature. This is mock UI integration; a persisted format or API/schema migration is later work with
its owning contracts and required review.

## 6. Checkpoints and acceptance

| Checkpoint | Scope                                                                                                              | Pass condition                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RE-0       | Engine/format/allowed-content decision, scoped document fixture, current save/version adapter and conversion rules | Reviewable decision; no accidental contract change, raw HTML execution or duplicate draft store                                                          |
| RE-1       | Visual text toolbar + preview, undo/redo, dirty/read-only/pending/error/conflict integration                       | Real typing/formatting survives save/reopen and document switches; old snapshots unchanged; mobile/keyboard/IME checks                                   |
| RE-2       | Approved sample media/link/table tools and expanded mode                                                           | Correct scoped selection, alt text, validation/revocation, no page overflow, focus restoration and consistent preview                                    |
| RE-3       | Advanced source mode if format/policy approved, migration/round-trip review and all-consumer integration           | Unsafe/unsupported source handled explicitly; original draft preserved on failed/lossy conversion; course/lesson/assessment adapters behave consistently |

Each checkpoint uses TL-141 in its commit message and only commits after the relevant gates pass.
The implementation can split subtask ownership later if checkpoints need independent branches;
no extra ticket/branch per file is needed. TL-140 consumes the finished adapter rather than building
another editor. The original planning change included no implementation; the linked checkpoint now records current source.

Verify empty/loading/error+retry/unavailable/ready; valid and read-only personas; draft versus
published version; failed save/stale revision/reset/identity switch; nested lists/long links/CJK
text/IME/undo selection; source conversion with unsupported content; blocked media; vi/en/zh,
375px/tablet/desktop, dark/light and keyboard/dialog focus. Confirm author data and editor chunks
are absent from initial learner/search bundles.

Run Prettier, contracts/typecheck/lint/format/tooling tests/i18n/build/budget and Astryx doctor.
Budgets remain unchanged; T5 still forbids new feature tests without separate owner authorization.
Browser evidence and tooling checks establish mock readiness, not runtime security/integration DoD.

## 7. Explicit open decisions

- Maintained engine, document format/schema version, sanitizer and plain-text migration path.
- Whether advanced code editing is needed at first delivery; allowed markup/attributes and lossy-conversion UX.
- Course rich-description versus lesson body semantics and assessment-instruction ownership.
- Supported media/table subset, accessibility controls and private asset retention/revocation behavior.
- Multilingual content ownership, source-language document variants and published-version preview parity.

Learner L2–L5 and Admin P6 keep their existing status. This request adds planned Instructor work;
it does not imply those phases have been implemented or canceled.

Owner amendment: image editing includes replacement, alt text, removal, alignment and size presets.
The implementation checkpoint selects Tiptap with validated JSON source mode; raw HTML is not supported.

## Current implementation status (2026-12-04)

RE-0–RE-3 UI capabilities now use the shared Tiptap/validated JSON implementation and approved image
subset. Course creation and all described read-only adapters are implemented. The implementation
record supersedes the earlier gap list; hardware IME compatibility, private media, real persistence
and multilingual document variants remain explicitly outside this mock delivery.
