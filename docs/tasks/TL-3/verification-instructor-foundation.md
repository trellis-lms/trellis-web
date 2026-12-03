# TL-3 — Instructor mock foundation checkpoint

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Verification: 2026-12-03. Branch: `feat/TL-3-instructor-mock`; parent `bc82cc4`.
The owner requested Instructor I0–I6 after Admin P5 and deferred Admin P6.

## Implemented boundary

The existing protected Studio gains a session-local preview environment only when auth mocking is
explicitly enabled. It uses no NODE_ENV condition, fake permission in tokens, new endpoint or mock
HTTP handler. Outside that branch the existing Studio components remain available. The original
course editor is preserved as a deferred LegacyCourseStudioPage; the public CourseStudioPage entry
point and route remain stable. Mock-off composition was checked in source; no real backend session
was used for integration testing.

The model links assigned course records, actual outline lessons, editable lesson content and
per-lesson revisions. The English course references the existing Admin source dataset-language,
version 8, by the shared source identifier shape. Chinese source assignment remains unknown rather
than borrowing an unrelated English source. No second source-governance engine is introduced.
Published version/reference modeling is owned by I1; question/submission/asset workflows follow
I2–I6. Existing sampled course summary metrics remain baseline fixture data at this checkpoint.

A lesson selection changes the actual editor heading, title, type, duration, description and
supporting content. Unsaved drafts live in the preview provider, survive switching lessons/routes
and remain after page-state errors. Save validates required fields, bounded integer duration,
capability, exact course/lesson scope and expected lesson revision in the pure model function.
Only the permitted basic lesson fields change; source/media metadata is not overwritten from form
payloads. Failure retains input. A conflict shows saved content and requires an explicit comparison
acknowledgement before retry; refreshing its expected revision preserves the draft. Pending submits
are guarded, and reset/persona generations reject a late save from an old preview state.

Instructor and Research presets see their own sample scopes; the assistant can view only the
assigned Chinese course and cannot edit. No-authoring access hides course content. Unknown and
out-of-scope course IDs use the same unavailable view. Non-default presets cannot expose unfinished
legacy areas through their navigation links. New-course creation is outside this preview's sample
workflow: its existing API form is not invoked by mock actions or a mock deep link. This does not
replace the existing runtime course-create contract.

The protected guard supplies its existing useMe result through a read-through context so the LMS
header can show the signed-in name/initials and link to the account page. Query ownership, loading,
error handling, tokens and API authorization remain unchanged; no server state is copied to a new
store. Importing the full query graph directly into the shared header added about 9 KiB to unrelated
Learner entries; the read-through context removed that growth. Budget thresholds were not changed.

## Browser evidence

- Chinese and English course links rendered their own lessons and content, rather than always
  rendering the Pinyin fixture. The save updated the outline and remained after course navigation.
- Draft title survived switching away and back. Duration zero was rejected. Simulated failed save
  preserved title/duration; simulated conflict disabled Save until the saved content was reviewed.
- The assistant could view the saved Chinese lesson with readonly fields and no Save button; switching
  to that preset while on the English course removed its title and content. No-authoring access showed
  the denied explanation. Unknown and unassigned deep links both showed the generic unavailable view.
- Ready/loading/empty/error/not-found scenarios were inspected. Retrying a page error preserved an
  unsaved draft. Reset restored original fixture contents and selection.
- English, Vietnamese and Chinese authoring labels rendered without raw namespace keys. Learning
  content retains its own source language. Relevant existing Studio-home and area-switch labels
  were localized as part of the affected surface.
- At 375×812 the header now places status below the title, with a smaller artwork; the course title
  occupies two normal lines rather than splitting words. Client/scroll width matched at 360px with
  the browser's 15px scrollbar. Tablet 768px client/scroll width matched at 753px. Mobile Menu stayed
  on the right, opened its existing drawer and closed correctly. Light/dark rendering was inspected.
- A fresh invalid-course/new-course walkthrough had no console errors. Client locale navigation
  retains the pre-existing root theme-script warning.

Validation uses the repository contract/type/lint/format/i18n/build/budget gates and the existing 76
unit tooling tests. No feature tests are added under T5. Real persistence, publishing, version
migration, teacher delegation, grading, ingestion or external-tool launches are not part of I0.

Final checkpoint: contracts, typecheck, zero-warning lint, formatting, all 76 tooling tests,
locale parity (1,938 keys), production build and bundle budget passed. Budget reported no
hard failures; Astryx doctor reported 12 passes, one general source-purity warning and no failures.
The Instructor and shared Learner headers were rendered with the signed-in account context.
