# TL-3 — Instructor course versions checkpoint

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related stories: [TL-19](https://tama-nguyen.atlassian.net/browse/TL-19),
[TL-20](https://tama-nguyen.atlassian.net/browse/TL-20),
[TL-21](https://tama-nguyen.atlassian.net/browse/TL-21).
Date: 2026-12-03. Branch: `feat/TL-3-instructor-mock`; parent `4829663`.

## Scope

I1 adds session-local published course snapshots and a separate working draft, course version
history, side-by-side saved-content comparison and explicit new-draft confirmation. Lesson and rule
inputs are keyed by course, draft edition and lesson. Switching to a published edition shows its
saved content read-only and retains the draft's unsaved input. New-draft creation copies a selected
saved edition without changing the source. One open draft per course is a review preset, not a
runtime policy decision. Existing preview enrollment/attempt references stay pinned to version 1.
Course-list edition state and sample learner count now follow this linked fixture graph.

Lesson requirements support same-edition lesson completion or a sample assessment minimum score.
Pure model validation rejects missing/cross-edition targets, self dependencies, cycles and invalid
scores. The screen shows the required learning sequence, with a named cycle path, and a collapsed
sample-learner preview. The sample combines requirements with ALL; final product semantics remain
open. Outcome selection uses explicit catalog editions with independent English CEFR and Chinese
sample goals. Missing, retired and mismatched-language goals cannot be saved. HSK sample labels do
not claim an official edition or CEFR equivalence.

Publishing is a separate capability from content editing. Preflight derives checks from the saved
draft, saved rules, selected sample assessment references, the Admin P5 sample usage-rights register
and unsaved editor inputs. Unknown source rights remain blocking; retry does not grant rights.
Confirmation creates a new snapshot; failures retain the draft. Optimistic revision checks, explicit
conflict review and direct transition capability/scope checks apply to all version actions. These are
fixture transitions, not runtime authorization or publishing endpoints. Assessment references are
I1 sample metadata; full revision payload resolution is part of I2. Document approval/source editing
and withdrawal workflows remain I5. Existing real-backend composition is preserved outside auth
mocking; the new versions route returns not found there. Mock-off was reviewed in source only.

Workflow dialogs load on demand, and the previous publish screen remains deferred for mock-off
composition. The feature does not raise bundle budgets or change generated contracts, tokens,
permissions in useMe, runtime APIs, or backend data. The original editor and publish screen are
preserved as legacy components.

## Observed browser checks

- A revised English draft title survived switching to published v1 and back. V1 kept its original
  title and had readonly fields with no lesson Save action.
- Preflight blocked publication while edits were unsaved. Returning to the draft retained the input.
  Saving title and a second goal updated only the working version; history comparison showed the
  old/new title and differing outcome lists.
- A simulated failed publish kept the confirmation and draft; retry created published v2. Creating
  draft v3 copied the selected saved edition. Existing enrollment/attempt references remained v1.
- An English course rejected a Chinese goal. A lesson rejected a dependency on itself. A two-lesson
  cycle was rejected after saving the first edge. Chinese publication stayed blocked by source
  rights/unsaved requirements. Assistant preview could inspect course history and checks without
  create/publish actions.
- Course and version screens had matching document client/scroll widths at mobile 375 (360px after
  the browser scrollbar). Version history cards and comparison columns stack. Light/dark and
  Vietnamese/English/Chinese renders were inspected without raw instructor namespace keys.
- Locale navigation remounts the local preview, as does reload; it is not durable storage. The
  pre-existing root theme-script warning remains visible during client locale navigation.

The owner requested this commit checkpoint before extending verification or starting I2. Retired
catalog and score-bound branches were reviewed in source, not separately exercised in the browser.
The newly extracted lazy confirmation dialogs and named cycle text have static gate coverage; the
core confirmation workflow was exercised before extraction. No feature tests were added under T5.

Final gate: contracts/typecheck/lint/format passed; all 76 existing tooling tests passed; locale
parity passed for 2,042 keys; production build passed; bundle budget reported zero failures.
Astryx doctor reported 12 passes, one general source-purity warning and zero failures.
