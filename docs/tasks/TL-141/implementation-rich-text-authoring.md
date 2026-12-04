# TL-141 — Rich text authoring implementation checkpoint

2026-12-04. Owner authorized implementation and requested a commit before the usage window expires.
This checkpoint adds existing-course overview, lesson description and assessment instruction adapters.
I11/TL-140 assessment delivery and operations has not started.

## Decisions

Use pinned Tiptap 3.35.1 (MIT) with React, StarterKit and TableKit. Astryx supplies controls and dialogs;
Tiptap supplies selection, document transactions and undo/redo. The editor is client-only and dynamically
loaded, following the [Next.js integration guide](https://tiptap.dev/docs/editor/getting-started/install/nextjs).
The lightweight renderer does not import the editor engine.

The mock stores a validated document JSON tree; it does not introduce a backend contract. Existing plain
text loads as literal paragraph text. Advanced source mode explicitly edits JSON, validates the complete
tree and engine schema, and preserves invalid input for correction. It does not accept executable HTML,
custom CSS or embeds. See [Tiptap JSON guidance](https://tiptap.dev/docs/guides/output-json-html) and
[setContent validation](https://tiptap.dev/docs/editor/api/commands/content/set-content).

Supported content: paragraphs, H2/H3, emphasis, lists, quotation, inline/code blocks, safe HTTP(S) links,
non-resizable tables and an approved public illustration preset. Images persist a course-scoped reference
and alt text, with left/center/right alignment and 50%/75%/full-width sizes. Selecting an image exposes
edit/remove controls. These controls replace the selected node or its attributes rather than inserting
another image. No real private resource library or upload service is implied.

The renderer builds React elements from validated nodes. URLs reject unsupported schemes and credentials;
asset URLs come only from the approved registry. Revocation replaces an image with an unavailable message.
The existing scope, revision and generation guards remain the mock mutation boundary. Course description
changes also participate in the unsaved-work publication guard. Published version snapshots remain separate.

## Provider responsibility split

`InstructorPreviewProvider` composes the model boundary and course, document, question, grading and teaching
workspaces. The model hook owns generation, persona, scenario outcomes and committed audit; workspace hooks
own their drafts and selection. Entity transitions retain business checks. Persona/reset clears workspace
drafts, and delayed commands read the current model/generation. This improves ownership and reviewability;
it does not claim measured render-performance gains or introduce a new store library.

## Browser evidence

Observed in the Vietnamese Instructor preview:

- Course text formatting, preview, save, expanded editor and preserved undo availability.
- Invalid script-like source rejected while input remains visible; cancel preserves the document.
- Table insertion and labelled preview; empty tables remain visible.
- Approved image insertion, required alt text, selection/edit, centered 50% preview, save,
  unavailable image after revocation and restoration after the scenario is reversed.
- Lesson italic formatting survives save and switching away/back; initial plain text is not falsely dirty.
- Assessment instruction text survives saving and reopening settings.
- Grading queue still renders its scoped two-submission sample after the provider refactor.
- Mobile 375px document width stays 375px, including the image preview; dark/light surfaces inspected.

No new feature tests were added (T5). Mechanical verification is recorded in the task index.

## Completion amendment — I10 mock adapters

The completion change adds rich descriptions to course creation with a typed, scope-checked local
transition. Failure retains the form and successful creation opens its actual new draft. The legacy
read-only details adapter uses the same editor/renderer without inventing a runtime save contract.
Published course/version views continue to read snapshot content rather than mutable drafts.
Assessment rehearsal and the independent learner sample start/attempt views now consume the lightweight
renderer; neither learner adapter imports Instructor fixtures or the editor engine.

Course creation uses Astryx FormLayout, compact fields, related metadata in a three-column desktop
row and a single mobile column. Its small editor grows with content; expanded mode remains available.
Duplicated helper banners and the nested narrow-page padding were removed. Vietnamese and Chinese
creation copy is translated. Browser-observed: creating a draft containing Vietnamese and Chinese
text opened the new course with the exact document restored; the compact layout was inspected in
light and dark at desktop and 375px (document width 375px, no horizontal page overflow). A delivery
created with mixed-language rich instructions rendered those instructions after confirmation.

RE-0–RE-3 UI capabilities are implemented for the selected JSON format and approved-media subset.
Authored content has one language per document; UI locale does not create translations or variants.
Undo survives expanded mode; switching lessons restores documents, not the engine undo stack.
Hardware IME/browser compatibility beyond the observed CJK text entry, exhaustive assistive-technology
coverage, runtime persistence/private assets and backend integration remain integration verification,
not implemented services or Jira Done. Learner L2–L5 are not completed by adding this read-only adapter.

## Mechanical checks

Contracts, TypeScript, zero-warning ESLint, Prettier, all 76 tooling tests, locale parity and production
build passed. Astryx doctor: 0 failures (one source-purity warning for native editor/rendering markup).
The first bundle check found two routes above the unchanged hard threshold. A fresh source-baseline
comparison also reproduced an existing progress-route excess. Client Webpack shared-chunk minimum
size is now 10 KB so route-specific controls can remain in smaller chunks; the standard Turbopack
configuration stays explicit for development. The resulting workspace budget check has no hard failures;
soft warnings remain. No budget limits were raised. No learner feature/layout change was retained.
