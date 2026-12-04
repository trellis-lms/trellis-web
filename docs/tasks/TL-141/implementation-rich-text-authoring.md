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

## Remaining acceptance

This is a reviewable implementation checkpoint, not full RE-0–RE-3 or runtime DoD. Course creation and
legacy Studio details remain on their existing guarded/plain-text flow. Learner delivery of rich assessment
instructions, multilingual document variants, full IME/keyboard focus matrix, all failure/conflict/persona
scenarios and all-consumer rendering review remain follow-up work. Undo history survives expanded mode;
switching a lesson remounts its editor and restores document content, not the engine undo stack. No real
persistence, file upload, security enforcement, grading release or assessment operations is implemented here.

## Mechanical checks

Contracts, TypeScript, zero-warning ESLint, Prettier, all 76 tooling tests, locale parity and production
build passed. Astryx doctor: 0 failures (one source-purity warning for native editor/rendering markup).
The first bundle check found two routes above the unchanged hard threshold. A fresh source-baseline
comparison also reproduced an existing progress-route excess. Client Webpack shared-chunk minimum
size is now 10 KB so route-specific controls can remain in smaller chunks; the standard Turbopack
configuration stays explicit for development. The resulting workspace budget check has no hard failures;
soft warnings remain. No budget limits were raised. No learner feature/layout change was retained.
